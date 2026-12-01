<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Actividad;
use App\Http\Requests\ActividadRequest;
use App\Http\Resources\ActividadResource;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class ActividadController extends Controller
{
    /**
     * GET /api/v1/actividades
     * Obtiene el listado de actividades con sus relaciones relacionales completas.
     */
    public function index(Request $request): JsonResponse
    {
        $query = Actividad::query();

        if ($request->has('estado') && !empty($request->query('estado'))) {
            $query->where('estado', $request->query('estado'));
        }

        if ($request->has('tipo') && !empty($request->query('tipo'))) {
            $query->where('tipo', $request->query('tipo'));
        }

        if ($request->has('docente_id') && !empty($request->query('docente_id'))) {
            $query->where(function ($q) use ($request) {
                $q->where('responsable_id', $request->query('docente_id'))
                  ->orWhere('docente_id', $request->query('docente_id'));
            });
        }

        if ($request->has('search') && !empty($request->query('search'))) {
            $search = $request->query('search');
            $query->where('nombre', 'like', "%{$search}%");
        }

        if ($request->has('fecha') && !empty($request->query('fecha'))) {
            $query->whereDate('fecha', $request->query('fecha'));
        }

        $actividades = $query->with([
            'docente',
            'responsable',
            'reservasEspacio.espacio',
            'reservasEquipamiento.equipamiento'
        ])
        ->orderBy('fecha', 'desc')
        ->orderBy('hora_inicio', 'asc')
        ->get();

        return response()->json([
            'data' => ActividadResource::collection($actividades)
        ]);
    }

    /**
     * POST /api/v1/actividades
     * Registra una nueva actividad garantizando integridad atómica (DB::transaction)
     * e insertando simultáneamente en 'actividades', 'reserva_espacio' y 'reserva_equipamiento'.
     */
    public function store(ActividadRequest $request): JsonResponse
    {
        return DB::transaction(function () use ($request) {
            $data = $request->validated();

            // Normalización de campos docente/responsable
            $responsableId = $data['responsable_id'] 
                ?? $data['docente_id'] 
                ?? $request->input('responsable_id')
                ?? $request->input('docente_id')
                ?? $request->user()?->id 
                ?? 1;

            // Normalización de participantes estimadas
            $participantes = $data['participantes_estimados'] 
                ?? $data['cantidad_alumnos'] 
                ?? $request->input('participantes_estimados')
                ?? $request->input('cantidad_alumnos')
                ?? 20;

            // 1. Crear registro en la tabla 'actividades'
            $actividad = Actividad::create([
                'nombre'                  => $data['nombre'],
                'tipo'                    => $data['tipo'],
                'responsable_id'          => $responsableId,
                'fecha'                   => $data['fecha'] ?? now()->toDateString(),
                'hora_inicio'             => $data['hora_inicio'] ?? '09:00:00',
                'hora_fin'                => $data['hora_fin'] ?? '11:00:00',
                'participantes_estimados' => $participantes,
                'estado'                  => $data['estado'] ?? 'programada',
            ]);

            // 2. Persistir Reserva de Espacio asociada (si fue enviado espacio_id)
            $espacioId = $request->input('espacio_id') ?? $data['espacio_id'] ?? null;
            if ($espacioId) {
                $fechaStr = $actividad->fecha;
                $inicio = Carbon::parse("{$fechaStr} {$actividad->hora_inicio}");
                $fin = Carbon::parse("{$fechaStr} {$actividad->hora_fin}");

                DB::table('reserva_espacio')->insert([
                    'actividad_id' => $actividad->id,
                    'espacio_id'   => $espacioId,
                    'hora_inicio'  => $inicio,
                    'hora_fin'     => $fin,
                    'estado'       => 'confirmada',
                    'created_at'   => now(),
                    'updated_at'   => now(),
                ]);
            }

            // 3. Persistir Equipamiento Reservado asociado (si se envían equipamientos)
            $equipamientos = $request->input('equipamiento_ids') 
                ?? $request->input('equipamientos') 
                ?? $data['equipamiento_ids'] 
                ?? [];

            if (!empty($equipamientos) && is_array($equipamientos)) {
                foreach ($equipamientos as $equipamientoId) {
                    DB::table('reserva_equipamiento')->insert([
                        'actividad_id'    => $actividad->id,
                        'equipamiento_id' => $equipamientoId,
                        'cantidad'        => 1,
                        'hora_inicio'     => $actividad->hora_inicio,
                        'hora_fin'        => $actividad->hora_fin,
                        'estado'          => 'confirmada',
                        'created_at'      => now(),
                        'updated_at'      => now(),
                    ]);
                }
            }

            return response()->json([
                'message' => 'Actividad académica registrada exitosamente con reserva de espacio y equipamiento integrados.',
                'data'    => new ActividadResource(
                    $actividad->load([
                        'docente',
                        'responsable',
                        'reservasEspacio.espacio',
                        'reservasEquipamiento.equipamiento'
                    ])
                )
            ], 201);
        });
    }

    /**
     * GET /api/v1/actividades/{id}
     * Muestra el detalle completo de una actividad específica con sus relaciones cargadas.
     */
    public function show($id): JsonResponse
    {
        $actividad = Actividad::with([
            'docente',
            'responsable',
            'reservasEspacio.espacio',
            'reservasEquipamiento.equipamiento'
        ])->findOrFail($id);

        return response()->json([
            'data' => new ActividadResource($actividad)
        ]);
    }

    /**
     * PUT/PATCH /api/v1/actividades/{id}
     * Actualiza la actividad de forma atómica y sincroniza sus reservas relacionales.
     */
    public function update(ActividadRequest $request, $id): JsonResponse
    {
        return DB::transaction(function () use ($request, $id) {
            $actividad = Actividad::findOrFail($id);
            $data = $request->validated();

            $actividad->update($data);

            // Actualización de espacio si viene espacio_id
            if ($request->has('espacio_id')) {
                $espacioId = $request->input('espacio_id');
                $fechaStr = $actividad->fecha;
                $inicio = Carbon::parse("{$fechaStr} {$actividad->hora_inicio}");
                $fin = Carbon::parse("{$fechaStr} {$actividad->hora_fin}");

                DB::table('reserva_espacio')
                    ->where('actividad_id', $actividad->id)
                    ->delete();

                if ($espacioId) {
                    DB::table('reserva_espacio')->insert([
                        'actividad_id' => $actividad->id,
                        'espacio_id'   => $espacioId,
                        'hora_inicio'  => $inicio,
                        'hora_fin'     => $fin,
                        'estado'       => 'confirmada',
                        'created_at'   => now(),
                        'updated_at'   => now(),
                    ]);
                }
            }

            return response()->json([
                'message' => 'Actividad actualizada exitosamente.',
                'data'    => new ActividadResource(
                    $actividad->fresh([
                        'docente',
                        'responsable',
                        'reservasEspacio.espacio',
                        'reservasEquipamiento.equipamiento'
                    ])
                )
            ]);
        });
    }

    /**
     * DELETE /api/v1/actividades/{id}
     * Elimina una actividad y limpia en cascada sus reservas relacionales asociadas.
     */
    public function destroy($id): JsonResponse
    {
        return DB::transaction(function () use ($id) {
            $actividad = Actividad::findOrFail($id);

            DB::table('reserva_espacio')->where('actividad_id', $actividad->id)->delete();
            DB::table('reserva_equipamiento')->where('actividad_id', $actividad->id)->delete();
            $actividad->delete();

            return response()->json([
                'message' => 'Actividad y reservas relacionales eliminadas exitosamente.'
            ]);
        });
    }
}
