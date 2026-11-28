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
     * Devuelve el payload completo consolidado para el Dashboard del Frontend:
     * - kpis
     * - alertas_recientes
     * - actividades_hoy
     * - ocupacion_espacios
     * - recursos_mayor_demanda
     */
    public function resumen(Request $request): \Illuminate\Http\JsonResponse
    {
        $hoy = Carbon::today();
        $inicioSemana = Carbon::now()->startOfWeek();
        $finSemana = Carbon::now()->endOfWeek();

        // 1. KPIs principales
        $alertasActivas = Alerta::whereIn('estado', ['activa', 'pendiente'])->count();
        $conflictosPendientes = DB::table('conflicto')->where('resuelto', false)->count();

        $alertasConsolidadas = $alertasActivas > 0 ? $alertasActivas : $conflictosPendientes;

        try {
            $reservasHoy = Reserva::whereDate('fecha_hora_inicio', $hoy)->where('estado', 'confirmada')->count();
            $reservasSemana = Reserva::whereBetween('fecha_hora_inicio', [$inicioSemana, $finSemana])->where('estado', 'confirmada')->count();
        } catch (\Throwable $e) {
            $reservasHoy = DB::table('actividades')->whereDate('fecha', $hoy)->count();
            $reservasSemana = DB::table('actividades')->whereBetween('fecha', [$inicioSemana->toDateString(), $finSemana->toDateString()])->count();
        }

        $kpis = [
            'total_espacios'            => Espacio::count(),
            'espacios_operativos'       => Espacio::whereIn('estado', ['disponible', 'operativo'])->count(),
            'espacios_mantenimiento'    => Espacio::where('estado', 'mantenimiento')->count(),
            'reservas_hoy'              => $reservasHoy,
            'reservas_semana'           => $reservasSemana,
            'alertas_activas'           => $alertasConsolidadas,
            'conflictos_pendientes'     => $conflictosPendientes,
            'equipos_fuera_de_servicio' => Equipamiento::whereIn('estado', ['mantenimiento', 'fuera_de_servicio'])->count(),
        ];

        // 2. Alertas Recientes
        try {
            $alertasRecientes = Alerta::with(['espacio', 'equipamiento'])
                ->whereIn('estado', ['activa', 'pendiente'])
                ->orderBy('created_at', 'desc')
                ->take(10)
                ->get();
        } catch (\Throwable $e) {
            $alertasRecientes = collect([]);
        }

        if ($alertasRecientes->isEmpty() && $conflictosPendientes > 0) {
            try {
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
            } catch (\Throwable $e) {
                $alertasRecientes = collect([]);
            }
        }

        // 3. Actividades de Hoy
        try {
            $actividadesHoy = DB::table('actividades')
                ->whereDate('fecha', $hoy)
                ->orderBy('hora_inicio', 'asc')
                ->get();
        } catch (\Throwable $e) {
            $actividadesHoy = collect([]);
        }

        // 4. Ocupación por Espacios
        try {
            $espacios = Espacio::all();
            $ocupacionEspacios = $espacios->map(function ($espacio) use ($hoy) {
                $horasReservadas = 0;
                try {
                    $reservas = Reserva::where('espacio_id', $espacio->id)
                        ->whereDate('fecha_hora_inicio', $hoy)
                        ->where('estado', 'confirmada')
                        ->get();

                    foreach ($reservas as $r) {
                        $inicio = Carbon::parse($r->fecha_hora_inicio);
                        $fin = Carbon::parse($r->fecha_hora_fin);
                        $horasReservadas += $fin->diffInHours($inicio);
                    }
                } catch (\Throwable $e) {
                    $horasReservadas = 0;
                }

                $porcentaje = $horasReservadas > 0 ? min(100, round(($horasReservadas / 8) * 100, 1)) : 0;

                return [
                    'espacio_id'           => $espacio->id,
                    'nombre'               => $espacio->nombre,
                    'tipo'                 => $espacio->tipo,
                    'total_reservas'       => $horasReservadas > 0 ? 1 : 0,
                    'horas_reservadas'     => $horasReservadas,
                    'porcentaje_ocupacion' => $porcentaje,
                ];
            })->sortByDesc('horas_reservadas')->values();
        } catch (\Throwable $e) {
            $ocupacionEspacios = collect([]);
        }

        // 5. Recursos con Mayor Demanda
        try {
            $recursosMayorDemanda = DB::table('equipamiento')
                ->leftJoin('equipamiento_reserva', 'equipamiento.id', '=', 'equipamiento_reserva.equipamiento_id')
                ->select(
                    'equipamiento.id',
                    'equipamiento.nombre',
                    'equipamiento.categoria',
                    'equipamiento.tipo_movilidad',
                    'equipamiento.estado',
                    DB::raw('COUNT(equipamiento_reserva.id) as total_reservas')
                )
                ->groupBy('equipamiento.id', 'equipamiento.nombre', 'equipamiento.categoria', 'equipamiento.tipo_movilidad', 'equipamiento.estado')
                ->orderBy('total_reservas', 'desc')
                ->take(5)
                ->get();
        } catch (\Throwable $e) {
            try {
                $recursosMayorDemanda = DB::table('equipamiento')
                    ->select('id', 'nombre', 'categoria', 'tipo_movilidad', 'estado', DB::raw('0 as total_reservas'))
                    ->take(5)
                    ->get();
            } catch (\Throwable $e2) {
                $recursosMayorDemanda = collect([]);
            }
        }

        return response()->json([
            'kpis'                   => $kpis,
            'alertas_recientes'      => $alertasRecientes,
            'actividades_hoy'        => $actividadesHoy,
            'ocupacion_espacios'     => $ocupacionEspacios,
            'recursos_mayor_demanda' => $recursosMayorDemanda,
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
                DB::raw('COUNT(equipamiento_reserva.id) as total_reservas')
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
