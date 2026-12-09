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
        // 1. Intentar detectar fecha específica en la consulta (ej: '4 de diciembre', '30/11', 'hoy', 'mañana')
        $fechaDetectada = $this->extraerFechaDePregunta($pregunta);

        // 2. Obtener contexto enriquecido en tiempo real de la base de datos
        $contextoBD = $this->obtenerContextoSistema($fechaDetectada);

        // 3. Intentar responder mediante Gemini API si la API Key existe
        $apiKey = env('GEMINI_API_KEY') ?: config('services.gemini.key');
        
        if (!empty($apiKey)) {
            try {
                $prompt = "Eres el Asistente Inteligente del Centro de Simulación InnovaLab (Sede 25 de Mayo 444, CABA).\n" .
                          "Responde de forma concisa, clara, precisa y profesional a la consulta del usuario utilizando ÚNICAMENTE la información real del sistema cargada a continuación:\n\n" .
                          "--- INFORMACIÓN EN TIEMPO REAL DE LA BASE DE DATOS ---\n" .
                          $contextoBD . "\n" .
                          "-----------------------------------------------------\n\n" .
                          "Consulta del usuario: {$pregunta}\n\n" .
                          "Instrucciones:\n" .
                          "- Si preguntan por actividades en una fecha específica, indica cursos y laboratorios de esa fecha.\n" .
                          "- Si preguntan por actividades en general o todas las fechas, enumera la agenda completa agrupada por día.\n" .
                          "- Si preguntan por disponibilidad de salas o laboratorios libres, lista los espacios operativos y sus capacidades.\n" .
                          "- Si solicitan un resumen operativo, proporciona indicadores clave (espacios, alertas, actividades del día/semana).\n" .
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
            return sprintf('%04d-%02d-%02d', Carbon::now()->year, $m[2], $m[1]);
        }

        // Reconocimiento de días con mes en texto (ej: "4 de diciembre", "30 noviembre")
        $meses = [
            'enero' => '01', 'febrero' => '02', 'marzo' => '03', 'abril' => '04',
            'mayo' => '05', 'junio' => '06', 'julio' => '07', 'agosto' => '08',
            'septiembre' => '09', 'octubre' => '10', 'noviembre' => '11', 'diciembre' => '12'
        ];

        foreach ($meses as $nombreMes => $numMes) {
            if (str_contains($p, $nombreMes)) {
                if (preg_match('/(\d{1,2})\s*(?:de)?\s*' . $nombreMes . '/', $p, $m)) {
                    return sprintf('%04d-%s-%02d', Carbon::now()->year, $numMes, (int)$m[1]);
                }
            }
        }

        return null;
    }

    /**
     * Genera el contexto dinámico con datos reales de la BD para inyectar en la IA
     */
    private function obtenerContextoSistema(?string $fechaEspecifica): string
    {
        try {
            $txt = "=== ESTADO DEL CENTRO DE SIMULACIÓN INNOVALAB ===\n\n";

            // Espacios
            $espacios = DB::table('espacios')->get();
            $txt .= "ESPACIOS Y LABORATORIOS (" . $espacios->count() . " total):\n";
            foreach ($espacios as $e) {
                $txt .= "- [ID {$e->id}] {$e->nombre} ({$e->tipo}, Capacidad: {$e->capacidad}, {$e->ubicacion}) -> Estado: '{$e->estado}'\n";
            }

            // Alertas
            $alertas = DB::table('alerta')->whereIn('estado', ['activa', 'pendiente'])->get();
            $txt .= "\nALERTAS ACTIVAS (" . $alertas->count() . "):\n";
            if ($alertas->isEmpty()) {
                $txt .= "- Sin alertas activas.\n";
            } else {
                foreach ($alertas as $a) {
                    $txt .= "- [{$a->tipo}] {$a->mensaje}\n";
                }
            }

            // Conflictos
            $conflictos = DB::table('conflicto')->where('resuelto', false)->get();
            $txt .= "\nCONFLICTOS DE HORARIO PENDIENTES (" . $conflictos->count() . "):\n";
            foreach ($conflictos as $c) {
                $txt .= "- {$c->descripcion}\n";
            }

            // Agenda de Actividades
            $txt .= "\nAGENDA DE ACTIVIDADES Y CURSOS:\n";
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
                $txt .= "(Filtro de fecha específica aplicado: {$fechaEspecifica})\n";
            }

            $actividades = $queryActividades->orderBy('actividades.fecha')->orderBy('actividades.hora_inicio')->get();

            if ($actividades->isEmpty()) {
                $txt .= "- No se registran actividades agendadas" . ($fechaEspecifica ? " para la fecha {$fechaEspecifica}." : ".") . "\n";
            } else {
                foreach ($actividades as $act) {
                    $lugar = $act->espacio_nombre ? "en {$act->espacio_nombre}" : "(Espacio no asignado)";
                    $txt .= "- Fecha: {$act->fecha} | Horario: {$act->hora_inicio} a {$act->hora_fin} | Actividad: '{$act->nombre}' ({$act->tipo}) {$lugar} [Estado: {$act->estado}]\n";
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

        // 1. Clasificación de Intención: Disponibilidad de Salas / Espacios
        if (str_contains($p, 'disponib') || str_contains($p, 'libre') || str_contains($p, 'libres') || str_contains($p, 'espacio') || str_contains($p, 'espacios') || str_contains($p, 'sala') || str_contains($p, 'salas') || str_contains($p, 'laboratorio') || str_contains($p, 'laboratorios') || str_contains($p, 'aula') || str_contains($p, 'aulas') || str_contains($p, 'salon')) {
            try {
                $espacios = DB::table('espacios')->whereIn('estado', ['disponible', 'operativo'])->get();
                if ($espacios->isEmpty()) {
                    return "Actualmente no se registran espacios marcados como disponibles en la base de datos.";
                }
                $lista = $espacios->map(fn($e) => "• **{$e->nombre}** ({$e->tipo}, cap. {$e->capacidad} pers. - {$e->ubicacion})")->implode("\n");
                
                $menciónFecha = $fechaEspecifica ? " (para la fecha " . Carbon::parse($fechaEspecifica)->format('d/m/Y') . ")" : "";
                return "🏫 **Espacios y Laboratorios Disponibles**{$menciónFecha} ({$espacios->count()} operativos en Sede 25 de Mayo 444):\n\n{$lista}";
            } catch (\Throwable $e) {
                return "Espacios de simulación operativos y disponibles para reserva.";
            }
        }

        // 2. Clasificación de Intención: Resumen Operativo / Métricas
        if (str_contains($p, 'resumen') || str_contains($p, 'estado') || str_contains($p, 'operativ') || str_contains($p, 'general') || str_contains($p, 'situacion') || str_contains($p, 'kpi') || str_contains($p, 'indicador')) {
            try {
                $totalEspacios = DB::table('espacios')->count();
                $espaciosDisponibles = DB::table('espacios')->whereIn('estado', ['disponible', 'operativo'])->count();
                $alertasActivas = DB::table('alerta')->whereIn('estado', ['activa', 'pendiente'])->count();
                $conflictos = DB::table('conflicto')->where('resuelto', false)->count();
                $actividadesHoy = DB::table('actividades')->where('fecha', Carbon::today()->toDateString())->where('estado', '!=', 'cancelada')->count();

                return "📊 **Resumen del Estado Operativo - Centro de Simulación InnovaLab (Sede 25 de Mayo 444)**:\n\n" .
                       "• **Espacios Operativos:** {$espaciosDisponibles} de {$totalEspacios} laboratorios/aulas disponibles.\n" .
                       "• **Actividades de Hoy:** {$actividadesHoy} actividades/talleres agendados.\n" .
                       "• **Alertas de Sistema:** {$alertasActivas} alertas activas.\n" .
                       "• **Conflictos Pendientes:** {$conflictos} incidencias de horario a resolver.\n\n" .
                       "Podés consultar la agenda detallada de cualquier día o pedirme la lista de laboratorios libres.";
            } catch (\Throwable $e) {
                return "Centro de Simulación InnovaLab (Sede 25 de Mayo 444, CABA): Sistema operativo disponible.";
            }
        }

        // 3. Clasificación de Intención: Alertas / Incidencias / Conflictos
        if (str_contains($p, 'alerta') || str_contains($p, 'alertas') || str_contains($p, 'incidencia') || str_contains($p, 'incidencias') || str_contains($p, 'falla') || str_contains($p, 'mantenimiento') || str_contains($p, 'conflicto') || str_contains($p, 'conflictos')) {
            try {
                $alertas = DB::table('alerta')->whereIn('estado', ['activa', 'pendiente'])->get();
                $conflictos = DB::table('conflicto')->where('resuelto', false)->get();

                if ($alertas->isEmpty() && $conflictos->isEmpty()) {
                    return "✅ **Sistema Sin Alertas**: No se registran incidencias ni alertas activas en este momento.";
                }

                $lista = "";
                foreach ($alertas as $a) {
                    $lista .= "• [{$a->tipo}] {$a->mensaje}\n";
                }
                foreach ($conflictos as $c) {
                    $lista .= "• [Conflicto Horario] {$c->descripcion}\n";
                }

                return "⚠️ **Alertas e Incidencias Activas**:\n\n{$lista}";
            } catch (\Throwable $e) {
                return "No hay incidencias críticas reportadas actualmente.";
            }
        }

        // 4. Clasificación de Intención: Equipamiento / Simuladores
        if (str_contains($p, 'equipo') || str_contains($p, 'equipos') || str_contains($p, 'equipamiento') || str_contains($p, 'simulador') || str_contains($p, 'simuladores') || str_contains($p, 'recurso') || str_contains($p, 'recursos')) {
            try {
                $equipos = DB::table('equipamiento')->take(10)->get();
                $lista = $equipos->map(fn($eq) => "• **{$eq->nombre}** ({$eq->categoria}) - Estado: {$eq->estado}")->implode("\n");
                return "🤖 **Equipamiento y Simuladores Destacados**:\n\n{$lista}";
            } catch (\Throwable $e) {
                return "Simuladores y equipamiento médico/industrial disponibles.";
            }
        }

        // 5. Clasificación de Intención: Actividades / Cursos / Agenda / Talleres
        if ($fechaEspecifica || str_contains($p, 'curso') || str_contains($p, 'cursos') || str_contains($p, 'actividad') || str_contains($p, 'actividades') || str_contains($p, 'taller') || str_contains($p, 'talleres') || str_contains($p, 'agenda') || str_contains($p, 'clase') || str_contains($p, 'clases') || str_contains($p, 'programad') || str_contains($p, 'agendad')) {
            
            // Subcaso 5.1: Consultar TODAS las fechas o la agenda general (sin fecha específica o si pide "todas")
            if (str_contains($p, 'toda') || str_contains($p, 'todas') || str_contains($p, 'todo') || !$fechaEspecifica) {
                try {
                    $actividades = DB::table('actividades')
                        ->leftJoin('reserva_espacio', 'actividades.id', '=', 'reserva_espacio.actividad_id')
                        ->leftJoin('espacios', 'reserva_espacio.espacio_id', '=', 'espacios.id')
                        ->where('actividades.estado', '!=', 'cancelada')
                        ->select(
                            'actividades.id',
                            'actividades.nombre',
                            'actividades.tipo',
                            'actividades.fecha',
                            'actividades.hora_inicio',
                            'actividades.hora_fin',
                            'actividades.estado',
                            'espacios.nombre as espacio_nombre'
                        )
                        ->orderBy('actividades.fecha', 'asc')
                        ->orderBy('actividades.hora_inicio', 'asc')
                        ->get();

                    if ($actividades->isEmpty()) {
                        return "📅 **Agenda General de Actividades**:\n\nNo hay cursos ni actividades académicas agendadas en la base de datos.";
                    }

                    $agrupadas = $actividades->groupBy('fecha');
                    $lista = "";
                    foreach ($agrupadas as $fechaStr => $items) {
                        $fechaFmt = Carbon::parse($fechaStr)->format('d/m/Y');
                        $lista .= "📅 **Agenda para el día {$fechaFmt}**:\n";
                        foreach ($items as $act) {
                            $sala = $act->espacio_nombre ? "📍 {$act->espacio_nombre}" : "📍 Espacio a confirmar";
                            $inicio = substr($act->hora_inicio, 0, 5);
                            $fin = substr($act->hora_fin, 0, 5);
                            $lista .= "  • **{$act->nombre}** ({$act->tipo}) | ⏰ {$inicio} a {$fin} hs | {$sala}\n";
                        }
                        $lista .= "\n";
                    }

                    return "📅 **Agenda Completa de Actividades Agendadas** ({$actividades->count()} actividades en total):\n\n{$lista}";
                } catch (\Throwable $e) {
                    return "Error al consultar la agenda general de actividades.";
                }
            }

            // Subcaso 5.2: Consultar una FECHA ESPECÍFICA (ej: "4 de diciembre", "hoy", "30/11")
            $targetDate = $fechaEspecifica;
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
                    return "📅 **Agenda para el día {$fechaFormateada}**:\n\nNo hay cursos ni actividades académicas agendadas para esta fecha en el Centro de Simulación.";
                }

                $lista = "";
                foreach ($actividades as $act) {
                    $sala = $act->espacio_nombre ? "📍 {$act->espacio_nombre}" : "📍 Espacio a confirmar";
                    $inicio = substr($act->hora_inicio, 0, 5);
                    $fin = substr($act->hora_fin, 0, 5);
                    $lista .= "• **{$act->nombre}** ({$act->tipo})\n  ⏰ {$inicio} a {$fin} hs | {$sala} | Estado: {$act->estado}\n\n";
                }

                return "📅 **Agenda de actividades para el día {$fechaFormateada}** ({$actividades->count()} agendadas):\n\n{$lista}";
            } catch (\Throwable $e) {
                return "Error al consultar la agenda para el día {$fechaFormateada}.";
            }
        }

        // 6. Default informativo si no encuadra en ninguna regla
        return "Centro de Simulación InnovaLab (Sede 25 de Mayo 444, CABA):\n\n" .
               "- Espacios operativos disponibles para reserva\n" .
               "- Sistema de alertas e incidencias activo\n\n" .
               "Podés preguntarme por actividades en fechas específicas (ej: '¿Qué hay el 4 de diciembre?'), disponibilidad de salas, equipamiento o un resumen operativo del centro.";
    }
}
