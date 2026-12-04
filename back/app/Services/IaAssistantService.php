<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;

class IaAssistantService
{
    /**
     * Procesa una consulta contextual del usuario usando Gemini AI si está configurado
     * o fallback inteligente con datos en tiempo real de PostgreSQL.
     */
    public function responderConsulta(string $pregunta, int $usuarioId): string
    {
        // 1. Intentar detectar fecha específica en la consulta
        $fechaDetectada = $this->extraerFechaDePregunta($pregunta);

        // 2. Obtener contexto enriquecido en tiempo real de la base de datos
        $contextoBD = $this->obtenerContextoSistema($fechaDetectada);

        // 3. Intentar responder mediante Gemini API si la API Key existe
        $apiKey = env('GEMINI_API_KEY') ?: config('services.gemini.key');
        
        if (!empty($apiKey)) {
            try {
                $prompt = "Eres el Asistente Inteligente del Centro de Simulación InnovaLab (Sede 25 de Mayo 444, CABA).
" .
                          "Responde de forma concisa, clara, precisa y profesional a la consulta del usuario utilizando ÚNICAMENTE la información real del sistema cargada a continuación:

" .
                          "--- INFORMACIÓN EN TIEMPO REAL DE LA BASE DE DATOS ---
" .
                          $contextoBD . "
" .
                          "-----------------------------------------------------

" .
                          "Consulta del usuario: {$pregunta}

" .
                          "Instrucciones:
" .
                          "- Si preguntan por actividades, cursos o agenda en una fecha específica, enumera los nombres, horarios y el laboratorio/aula asignado.
" .
                          "- Si preguntan por disponibilidad de salas, lista las salas operativas y sus capacidades.
" .
                          "- Si solicitan un resumen operativo, proporciona los indicadores clave (espacios, alertas, actividades del día/semana).
" .
                          "- Sé directo, profesional e institucional.";

                $response = Http::timeout(10)->post("https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={$apiKey}", [
                    'contents' => [
                        [
                            'parts' => [
                                ['text' => $prompt]
                            ]
                        ]
                    ]
                ]);

                if ($response->successful()) {
                    $json = $response->json();
                    $textoRespuesta = $json['candidates'][0]['content']['parts'][0]['text'] ?? null;
                    if (!empty($textoRespuesta)) {
                        return trim($textoRespuesta);
                    }
                } else {
                    Log::warning("Gemini API Error Response: " . $response->body());
                }
            } catch (\Throwable $e) {
                Log::error("Excepción al conectar con Gemini API: " . $e->getMessage());
            }
        }

        // 4. Fallback local mediante motor de reglas e interpretación de BD SQL
        return $this->responderFallbackLocal($pregunta, $fechaDetectada);
    }

    /**
     * Extrae fechas mencionadas en lenguaje natural ('4 de diciembre', '30/11', 'hoy', 'mañana')
     */
    private function extraerFechaDePregunta(string $pregunta): ?string
    {
        $p = mb_strtolower($pregunta);

        if (str_contains($p, 'hoy')) {
            return Carbon::today()->toDateString();
        }

        if (str_contains($p, 'mañana') || str_contains($p, 'manana')) {
            return Carbon::tomorrow()->toDateString();
        }

        // Formato ISO YYYY-MM-DD o DD/MM/YYYY
        if (preg_match('/(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})/', $p, $m)) {
            return sprintf('%04d-%02d-%02d', $m[1], $m[2], $m[3]);
        }
        if (preg_match('/(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/', $p, $m)) {
            return sprintf('%04d-%02d-%02d', $m[3], $m[2], $m[1]);
        }
        if (preg_match('/(\d{1,2})[\/-](\d{1,2})/', $p, $m)) {
            $anio = Carbon::now()->year;
            return sprintf('%04d-%02d-%02d', $anio, $m[2], $m[1]);
        }

        // Formato '4 de diciembre', '30 de noviembre'
        $meses = [
            'enero' => '01', 'febrero' => '02', 'marzo' => '03', 'abril' => '04',
            'mayo' => '05', 'junio' => '06', 'julio' => '07', 'agosto' => '08',
            'septiembre' => '09', 'octubre' => '10', 'noviembre' => '11', 'diciembre' => '12'
        ];

        foreach ($meses as $nombreMes => $numMes) {
            if (str_contains($p, $nombreMes)) {
                if (preg_match('/(\d{1,2})\s*(?:de)?\s*' . $nombreMes . '/', $p, $m)) {
                    $dia = (int)$m[1];
                    $anio = Carbon::now()->year;
                    return sprintf('%04d-%s-%02d', $anio, $numMes, $dia);
                }
            }
        }

        return null;
    }

    /**
     * Construye un contexto completo con la base de datos para la IA
     */
    private function obtenerContextoSistema(?string $fechaEspecifica): string
    {
        try {
            $txt = "=== ESTADO DEL CENTRO DE SIMULACIÓN INNOVALAB ===

";

            // Espacios
            $espacios = DB::table('espacios')->get();
            $txt .= "ESPACIOS Y LABORATORIOS (" . $espacios->count() . " total):
";
            foreach ($espacios as $e) {
                $txt .= "- [ID {$e->id}] {$e->nombre} ({$e->tipo}, Capacidad: {$e->capacidad}, {$e->ubicacion}) -> Estado: '{$e->estado}'
";
            }

            // Alertas
            $alertas = DB::table('alerta')->whereIn('estado', ['activa', 'pendiente'])->get();
            $txt .= "
ALERTAS ACTIVAS (" . $alertas->count() . "):
";
            if ($alertas->isEmpty()) {
                $txt .= "- Sin alertas activas.
";
            } else {
                foreach ($alertas as $a) {
                    $txt .= "- [{$a->tipo}] {$a->mensaje}
";
                }
            }

            // Conflictos
            $conflictos = DB::table('conflicto')->where('resuelto', false)->get();
            $txt .= "
CONFLICTOS DE HORARIO PENDIENTES (" . $conflictos->count() . "):
";
            foreach ($conflictos as $c) {
                $txt .= "- {$c->descripcion}
";
            }

            // Agenda de Actividades
            $txt .= "
AGENDA DE ACTIVIDADES Y CURSOS:
";
            $queryActividades = DB::table('actividades')
                ->leftJoin('reserva_espacio', 'actividades.id', '=', 'reserva_espacio.actividad_id')
                ->leftJoin('espacios', 'reserva_espacio.espacio_id', '=', 'espacios.id')
                ->select(
                    'actividades.id',
                    'actividades.nombre',
                    'actividades.tipo',
                    'actividades.fecha',
                    'actividades.hora_inicio',
                    'actividades.hora_fin',
                    'actividades.estado',
                    'espacios.nombre as espacio_nombre'
                );

            if ($fechaEspecifica) {
                $queryActividades->where('actividades.fecha', $fechaEspecifica);
                $txt .= "(Filtro de fecha aplicado: {$fechaEspecifica})
";
            }

            $actividades = $queryActividades->orderBy('actividades.fecha')->orderBy('actividades.hora_inicio')->get();

            if ($actividades->isEmpty()) {
                $txt .= "- No se registran actividades agendadas" . ($fechaEspecifica ? " para la fecha {$fechaEspecifica}." : ".") . "
";
            } else {
                foreach ($actividades as $act) {
                    $lugar = $act->espacio_nombre ? "en {$act->espacio_nombre}" : "(Espacio no asignado)";
                    $txt .= "- {$act->fecha} | {$act->hora_inicio} a {$act->hora_fin}: '{$act->nombre}' ({$act->tipo}) {$lugar} [Estado: {$act->estado}]
";
                }
            }

            return $txt;
        } catch (\Throwable $e) {
            return "Datos del sistema parcialmente cargados.";
        }
    }

    /**
     * Fallback cuando Gemini API no responde o no está configurada la API Key
     */
    private function responderFallbackLocal(string $pregunta, ?string $fechaEspecifica): string
    {
        $p = mb_strtolower($pregunta);

        // A. Consulta de Agenda / Cursos / Actividades por Fecha
        if ($fechaEspecifica || str_contains($p, 'curso') || str_contains($p, 'actividad') || str_contains($p, 'taller') || str_contains($p, 'agenda') || str_contains($p, 'clase') || str_contains($p, 'programad')) {
            $targetDate = $fechaEspecifica ?: Carbon::today()->toDateString();
            $fechaFormateada = Carbon::parse($targetDate)->format('d/m/Y');

            try {
                $actividades = DB::table('actividades')
                    ->leftJoin('reserva_espacio', 'actividades.id', '=', 'reserva_espacio.actividad_id')
                    ->leftJoin('espacios', 'reserva_espacio.espacio_id', '=', 'espacios.id')
                    ->where('actividades.fecha', $targetDate)
                    ->where('actividades.estado', '!=', 'cancelada')
                    ->select(
                        'actividades.nombre',
                        'actividades.tipo',
                        'actividades.hora_inicio',
                        'actividades.hora_fin',
                        'actividades.participantes_estimados',
                        'actividades.estado',
                        'espacios.nombre as espacio_nombre'
                    )
                    ->orderBy('actividades.hora_inicio')
                    ->get();

                if ($actividades->isEmpty()) {
                    return "📅 **Agenda para el día {$fechaFormateada}**:

No hay cursos ni actividades académicas agendadas para esta fecha en el Centro de Simulación.";
                }

                $lista = "";
                foreach ($actividades as $act) {
                    $sala = $act->espacio_nombre ? "📍 {$act->espacio_nombre}" : "📍 Espacio a confirmar";
                    $inicio = substr($act->hora_inicio, 0, 5);
                    $fin = substr($act->hora_fin, 0, 5);
                    $lista .= "• **{$act->nombre}** ({$act->tipo})
  ⏰ {$inicio} a {$fin} hs | {$sala} | Estado: {$act->estado}

";
                }

                return "📅 **Agenda de actividades para el día {$fechaFormateada}** ({$actividades->count()} agendadas):

{$lista}";
            } catch (\Throwable $e) {
                return "Error al consultar la agenda para el día {$fechaFormateada}.";
            }
        }

        // B. Consulta de Resumen Operativo del Centro
        if (str_contains($p, 'resumen') || str_contains($p, 'estado') || str_contains($p, 'operativ') || str_contains($p, 'general') || str_contains($p, 'situacion')) {
            try {
                $totalEspacios = DB::table('espacios')->count();
                $espaciosDisponibles = DB::table('espacios')->whereIn('estado', ['disponible', 'operativo'])->count();
                $alertasActivas = DB::table('alerta')->whereIn('estado', ['activa', 'pendiente'])->count();
                $conflictos = DB::table('conflicto')->where('resuelto', false)->count();
                $actividadesHoy = DB::table('actividades')->where('fecha', Carbon::today()->toDateString())->where('estado', '!=', 'cancelada')->count();

                return "📊 **Resumen del Estado Operativo - Centro de Simulación InnovaLab (Sede 25 de Mayo 444)**:

" .
                       "• **Espacios Operativos:** {$espaciosDisponibles} de {$totalEspacios} laboratorios/aulas disponibles.
" .
                       "• **Actividades de Hoy:** {$actividadesHoy} actividades/talleres agendados.
" .
                       "• **Alertas de Sistema:** {$alertasActivas} alertas activas.
" .
                       "• **Conflictos Pendientes:** {$conflictos} incidencias de horario a resolver.

" .
                       "Podés consultar la agenda detallada de cualquier día o pedirme la lista de laboratorios libres.";
            } catch (\Throwable $e) {
                return "Centro de Simulación InnovaLab (Sede 25 de Mayo 444, CABA): Sistema operativo disponible.";
            }
        }

        // C. Disponibilidad de Salas / Espacios
        if (str_contains($p, 'disponib') || str_contains($p, 'libre') || str_contains($p, 'espacio') || str_contains($p, 'sala') || str_contains($p, 'laboratorio') || str_contains($p, 'aula')) {
            try {
                $espacios = DB::table('espacios')->whereIn('estado', ['disponible', 'operativo'])->get();
                if ($espacios->isEmpty()) {
                    return "Actualmente no se registran espacios marcados como disponibles en la base de datos.";
                }
                $lista = $espacios->map(fn($e) => "• **{$e->nombre}** ({$e->tipo}, cap. {$e->capacidad} pers. - {$e->ubicacion})")->implode("
");
                return "🏫 **Espacios y Laboratorios Disponibles** ({$espacios->count()} disponibles en Sede 25 de Mayo 444):

{$lista}";
            } catch (\Throwable $e) {
                return "Espacios de simulación operativos y disponibles para reserva.";
            }
        }

        // D. Alertas / Incidencias
        if (str_contains($p, 'alerta') || str_contains($p, 'incidencia') || str_contains($p, 'falla') || str_contains($p, 'mantenimiento') || str_contains($p, 'conflicto')) {
            try {
                $alertas = DB::table('alerta')->whereIn('estado', ['activa', 'pendiente'])->get();
                if ($alertas->isEmpty()) {
                    return "✅ **Sistema Sin Alertas**: No se registran incidencias ni alertas activas en este momento.";
                }
                $lista = $alertas->map(fn($a) => "• [{$a->tipo}] {$a->mensaje}")->implode("
");
                return "⚠️ **Alertas e Incidencias Activas** ({$alertas->count()} registradas):

{$lista}";
            } catch (\Throwable $e) {
                return "No hay incidencias críticas reportadas actualmente.";
            }
        }

        // E. Equipamiento / Simuladores
        if (str_contains($p, 'equipo') || str_contains($p, 'equipamiento') || str_contains($p, 'simulador') || str_contains($p, 'recurso')) {
            try {
                $equipos = DB::table('equipamiento')->take(8)->get();
                $lista = $equipos->map(fn($eq) => "• **{$eq->nombre}** ({$eq->categoria}) - Estado: {$eq->estado}")->implode("
");
                return "🤖 **Equipamiento y Simuladores Destacados**:

{$lista}";
            } catch (\Throwable $e) {
                return "Simuladores y equipamiento médico/industrial disponibles.";
            }
        }

        // F. Default informativo si no encuadra en ninguna regla anterior
        return "Centro de Simulación InnovaLab (Sede 25 de Mayo 444, CABA):

" .
               "- Espacios operativos disponibles para reserva
" .
               "- Sistema de alertas e incidencias activo

" .
               "Podés preguntarme por actividades en fechas específicas (ej: '¿Qué hay el 4 de diciembre?'), disponibilidad de salas, equipamiento o un resumen operativo del centro.";
    }
}
