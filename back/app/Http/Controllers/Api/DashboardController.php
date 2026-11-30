<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Espacio;
use App\Models\Equipamiento;
use App\Models\Reserva;
use App\Models\Alerta;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class DashboardController extends Controller
{
    /**
     * GET /api/v1/dashboard/resumen
     * Devuelve el payload completo consolidado con ALIASES para compatibilidad total con Frontend.
     */
    public function resumen(Request $request): \Illuminate\Http\JsonResponse
    {
        $hoy = Carbon::today();
        $todayStr = $hoy->toDateString();
        $timeNow = Carbon::now()->toTimeString();
        $inicioSemana = Carbon::now()->startOfWeek();
        $finSemana = Carbon::now()->endOfWeek();

        // 1. KPIs principales
        $alertasActivas = 0;
        $conflictosPendientes = 0;
        try {
            $alertasActivas = Alerta::whereIn('estado', ['activa', 'pendiente'])->count();
            $conflictosPendientes = DB::table('conflicto')->where('resuelto', false)->count();
        } catch (\Throwable $e) {
            // Fallback si la tabla no existe
        }

        $alertasConsolidadas = $alertasActivas > 0 ? $alertasActivas : $conflictosPendientes;

        $kpis = [
            'total_espacios'            => Espacio::count(),
            'espacios_operativos'       => Espacio::whereIn('estado', ['disponible', 'operativo'])->count(),
            'espacios_mantenimiento'    => Espacio::where('estado', 'mantenimiento')->count(),
            'reservas_hoy'              => Reserva::whereDate('fecha_hora_inicio', $hoy)->where('estado', 'confirmada')->count(),
            'reservas_semana'           => Reserva::whereBetween('fecha_hora_inicio', [$inicioSemana, $finSemana])->where('estado', 'confirmada')->count(),
            'alertas_activas'           => $alertasConsolidadas,
            'conflictos_pendientes'     => $conflictosPendientes,
            'equipos_fuera_de_servicio' => Equipamiento::whereIn('estado', ['mantenimiento', 'fuera_de_servicio'])->count(),
        ];

        // 2. Alertas Recientes
        $alertasRecientes = collect();
        try {
            $alertasRecientes = Alerta::with(['espacio', 'equipamiento'])
                ->whereIn('estado', ['activa', 'pendiente'])
                ->orderBy('created_at', 'desc')
                ->take(10)
                ->get();

            if ($alertasRecientes->isEmpty() && $conflictosPendientes > 0) {
                $conflictos = DB::table('conflicto')
                    ->where('resuelto', false)
                    ->orderBy('created_at', 'desc')
                    ->take(10)
                    ->get();

                $alertasRecientes = $conflictos->map(function ($c) {
                    return [
                        'id'           => $c->id,
                        'tipo'         => $c->tipo ?? 'conflicto_reserva',
                        'mensaje'      => $c->descripcion ?? 'Conflicto de horario detectado',
                        'estado'       => 'activa',
                        'created_at'   => $c->created_at ?? $c->fecha_detectado ?? now(),
                        'espacio'      => $c->espacio_id ? Espacio::find($c->espacio_id) : null,
                        'equipamiento' => $c->equipamiento_id ? Equipamiento::find($c->equipamiento_id) : null,
                    ];
                });
            }
        } catch (\Throwable $e) {
            $alertasRecientes = collect();
        }

        // 3. Actividades de Hoy (Actualización automática de estado + Join con Espacios)
        $actividadesHoy = collect();
        try {
            // Transición automática de estado
            DB::table('actividades')
                ->whereNotIn('estado', ['cancelada', 'finalizada'])
                ->where(function ($query) use ($todayStr, $timeNow) {
                    $query->where('fecha', '<', $todayStr)
                          ->orWhere(function ($q) use ($todayStr, $timeNow) {
                              $q->where('fecha', $todayStr)
                                ->where('hora_fin', '<', $timeNow);
                          });
                })
                ->update(['estado' => 'finalizada']);

            DB::table('actividades')
                ->where('estado', 'programada')
                ->where('fecha', $todayStr)
                ->where('hora_inicio', '<=', $timeNow)
                ->where('hora_fin', '>=', $timeNow)
                ->update(['estado' => 'en_curso']);

            // Consulta de actividades de hoy con información del espacio reservado
            $actividadesRaw = DB::table('actividades')
                ->leftJoin('reserva_espacio', 'actividades.id', '=', 'reserva_espacio.actividad_id')
                ->leftJoin('espacios', 'reserva_espacio.espacio_id', '=', 'espacios.id')
                ->whereDate('actividades.fecha', $todayStr)
                ->select(
                    'actividades.id',
                    'actividades.nombre',
                    'actividades.tipo',
                    'actividades.fecha',
                    'actividades.hora_inicio',
                    'actividades.hora_fin',
                    'actividades.participantes_estimados',
                    'actividades.estado',
                    'espacios.id as espacio_id',
                    'espacios.nombre as espacio_nombre',
                    'espacios.ubicacion as espacio_ubicacion'
                )
                ->orderBy('actividades.hora_inicio', 'asc')
                ->get();

            $actividadesHoy = $actividadesRaw->map(function ($a) {
                return [
                    'id'                      => $a->id,
                    'nombre'                  => $a->nombre,
                    'tipo'                    => $a->tipo,
                    'fecha'                   => $a->fecha,
                    'hora_inicio'             => $a->hora_inicio,
                    'hora_fin'                => $a->hora_fin,
                    'participantes_estimados' => $a->participantes_estimados,
                    'estado'                  => $a->estado,
                    'espacio_nombre'          => $a->espacio_nombre ?? 'Sin espacio asignado',
                    'espacio'                 => $a->espacio_id ? [
                        'id'        => $a->espacio_id,
                        'nombre'    => $a->espacio_nombre,
                        'ubicacion' => $a->espacio_ubicacion
                    ] : null
                ];
            });
        } catch (\Throwable $e) {
            $actividadesHoy = collect();
        }

        // 4. Ocupación por Espacios
        $ocupacionEspacios = collect();
        try {
            $espacios = Espacio::all();
            $ocupacionEspacios = $espacios->map(function ($espacio) use ($hoy) {
                $reservas = Reserva::where('espacio_id', $espacio->id)
                    ->whereDate('fecha_hora_inicio', $hoy)
                    ->where('estado', 'confirmada')
                    ->get();

                $horas = 0;
                foreach ($reservas as $r) {
                    $inicio = Carbon::parse($r->fecha_hora_inicio);
                    $fin = Carbon::parse($r->fecha_hora_fin);
                    $horas += $fin->diffInHours($inicio);
                }

                $porcentaje = $horas > 0 ? min(100, round(($horas / 8) * 100, 1)) : 0;

                return [
                    'espacio_id'           => $espacio->id,
                    'nombre'               => $espacio->nombre,
                    'tipo'                 => $espacio->tipo,
                    'total_reservas'       => $reservas->count(),
                    'horas_reservadas'     => $horas,
                    'porcentaje_ocupacion' => $porcentaje,
                ];
            })->sortByDesc('horas_reservadas')->values();
        } catch (\Throwable $e) {
            $ocupacionEspacios = collect();
        }

        // 5. Recursos con Mayor Demanda
        $recursosMayorDemanda = collect();
        try {
            $recursosMayorDemanda = DB::table('equipamiento')
                ->leftJoin('equipamiento_reserva', 'equipamiento.id', '=', 'equipamiento_reserva.equipamiento_id')
                ->select(
                    'equipamiento.id',
                    'equipamiento.nombre',
                    'equipamiento.numero_identificacion',
                    'equipamiento.categoria',
                    'equipamiento.tipo_movilidad',
                    'equipamiento.estado',
                    DB::raw('COUNT(equipamiento_reserva.reserva_id) as total_reservas')
                )
                ->groupBy('equipamiento.id', 'equipamiento.nombre', 'equipamiento.numero_identificacion', 'equipamiento.categoria', 'equipamiento.tipo_movilidad', 'equipamiento.estado')
                ->orderBy('total_reservas', 'desc')
                ->take(5)
                ->get();
        } catch (\Throwable $e) {
            $recursosMayorDemanda = collect();
        }

        $critico = collect();
        try {
            $critico = Equipamiento::whereIn('estado', ['mantenimiento', 'fuera_de_servicio'])
                ->get(['id', 'nombre', 'numero_identificacion', 'categoria', 'estado', 'updated_at']);
        } catch (\Throwable $e) {
            $critico = collect();
        }

        return response()->json([
            'kpis'                               => $kpis,
            'alertas_recientes'                  => $alertasRecientes,
            'alertas'                            => $alertasRecientes,
            'actividades_hoy'                    => $actividadesHoy,
            'actividades'                        => $actividadesHoy,
            'ocupacion_espacios'                 => $ocupacionEspacios,
            'espacios_mas_utilizados'            => $ocupacionEspacios,
            'ocupacion_por_espacio'              => $ocupacionEspacios,
            'recursos_mayor_demanda'             => $recursosMayorDemanda,
            'equipos_mas_demandados'             => $recursosMayorDemanda,
            'equipamiento_critico_mantenimiento' => $critico,
        ]);
    }

    public function ocupacionEspacios(Request $request): \Illuminate\Http\JsonResponse
    {
        $fechaDesde = $request->query('fecha_desde', Carbon::now()->startOfMonth()->toDateString());
        $fechaHasta = $request->query('fecha_hasta', Carbon::now()->endOfMonth()->toDateString());

        $espacios = Espacio::all();

        $reporte = $espacios->map(function ($espacio) use ($fechaDesde, $fechaHasta) {
            $reservas = Reserva::where('espacio_id', $espacio->id)
                ->whereBetween('fecha_hora_inicio', [$fechaDesde, $fechaHasta])
                ->where('estado', 'confirmada')
                ->get();

            $horasReservadas = 0;
            foreach ($reservas as $r) {
                $inicio = Carbon::parse($r->fecha_hora_inicio);
                $fin = Carbon::parse($r->fecha_hora_fin);
                $horasReservadas += $fin->diffInHours($inicio);
            }

            $disponibilidadTotal = 160;
            $porcentaje = $disponibilidadTotal > 0 ? min(100, round(($horasReservadas / $disponibilidadTotal) * 100, 1)) : 0;

            return [
                'espacio_id'           => $espacio->id,
                'nombre'               => $espacio->nombre,
                'tipo'                 => $espacio->tipo,
                'total_reservas'       => $reservas->count(),
                'horas_reservadas'     => $horasReservadas,
                'porcentaje_ocupacion' => $porcentaje,
            ];
        });

        return response()->json([
            'periodo' => [
                'desde' => $fechaDesde,
                'hasta' => $fechaHasta,
            ],
            'espacios_mas_utilizados' => $reporte->sortByDesc('horas_reservadas')->values(),
        ]);
    }

    public function usoEquipamiento(Request $request): \Illuminate\Http\JsonResponse
    {
        $demandados = DB::table('equipamiento')
            ->leftJoin('equipamiento_reserva', 'equipamiento.id', '=', 'equipamiento_reserva.equipamiento_id')
            ->select(
                'equipamiento.id',
                'equipamiento.nombre',
                'equipamiento.categoria',
                'equipamiento.tipo_movilidad',
                'equipamiento.estado',
                DB::raw('COUNT(equipamiento_reserva.reserva_id) as total_reservas')
            )
            ->groupBy('equipamiento.id', 'equipamiento.nombre', 'equipamiento.categoria', 'equipamiento.tipo_movilidad', 'equipamiento.estado')
            ->orderBy('total_reservas', 'desc')
            ->get();

        $critico = Equipamiento::whereIn('estado', ['mantenimiento', 'fuera_de_servicio'])
            ->get(['id', 'nombre', 'categoria', 'estado', 'updated_at']);

        return response()->json([
            'equipos_mas_demandados'              => $demandados,
            'equipamiento_critico_mantenimiento' => $critico,
        ]);
    }

    public function metricasConflictos(): \Illuminate\Http\JsonResponse
    {
        $total = Alerta::count();
        $resueltos = Alerta::where('estado', 'resuelta')->count();
        $pendientes = Alerta::whereIn('estado', ['activa', 'pendiente'])->count();

        $desglose = Alerta::select('tipo', DB::raw('count(*) as cantidad'))
            ->groupBy('tipo')
            ->pluck('cantidad', 'tipo');

        return response()->json([
            'total_conflictos_detectados' => $total,
            'conflictos_resueltos'        => $resueltos,
            'conflictos_pendientes'       => $pendientes,
            'desglose_por_tipo'           => $desglose,
        ]);
    }
}
