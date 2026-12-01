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
     */
    public function index(Request ): JsonResponse
    {
        try {
             = Actividad::query();

            if (->filled('estado')) {
                ->where('estado', ->query('estado'));
            }

            if (->filled('tipo')) {
                ->where('tipo', ->query('tipo'));
            }

            if (->filled('docente_id')) {
                ->where('responsable_id', ->query('docente_id'));
            } elseif (->filled('responsable_id')) {
                ->where('responsable_id', ->query('responsable_id'));
            }

            if (->filled('search')) {
                 = ->query('search');
                ->where('nombre', 'like', "%{}%");
            }

            if (->filled('fecha')) {
                ->whereDate('fecha', ->query('fecha'));
            }

             = ->with([
                'responsable',
                'docente',
                'reservasEspacio.espacio',
                'reservasEquipamiento.equipamiento'
            ])
            ->orderBy('fecha', 'desc')
            ->orderBy('hora_inicio', 'asc')
            ->get();

            return response()->json([
                'data' => ActividadResource::collection()
            ]);
        } catch (\Throwable ) {
            return response()->json([
                'error'   => 'Ocurrió un problema al obtener las actividades',
                'message' => ->getMessage(),
                'data'    => []
            ], 500);
        }
    }

    /**
     * POST /api/v1/actividades
     */
    public function store(ActividadRequest ): JsonResponse
    {
        return DB::transaction(function () use () {
             = ->validated();

             = ['responsable_id'] 
                ?? ['docente_id'] 
                ?? ->input('responsable_id')
                ?? ->input('docente_id')
                ?? ->user()?->id 
                ?? 1;

             = ['participantes_estimados'] 
                ?? ['cantidad_alumnos'] 
                ?? ->input('participantes_estimados')
                ?? ->input('cantidad_alumnos')
                ?? 20;

             = Actividad::create([
                'nombre'                  => ['nombre'],
                'tipo'                    => ['tipo'],
                'responsable_id'          => ,
                'fecha'                   => ['fecha'] ?? now()->toDateString(),
                'hora_inicio'             => ['hora_inicio'] ?? '09:00:00',
                'hora_fin'                => ['hora_fin'] ?? '11:00:00',
                'participantes_estimados' => ,
                'estado'                  => ['estado'] ?? 'programada',
            ]);

             = ->input('espacio_id') ?? ['espacio_id'] ?? null;
            if () {
                 = ->fecha;
                 = Carbon::parse("{} {->hora_inicio}");
                 = Carbon::parse("{} {->hora_fin}");

                DB::table('reserva_espacio')->insert([
                    'actividad_id' => ->id,
                    'espacio_id'   => ,
                    'hora_inicio'  => ,
                    'hora_fin'     => ,
                    'estado'       => 'confirmada',
                    'created_at'   => now(),
                    'updated_at'   => now(),
                ]);
            }

             = ->input('equipamiento_ids') 
                ?? ->input('equipamientos') 
                ?? ['equipamiento_ids'] 
                ?? [];

            if (!empty() && is_array()) {
                foreach ( as ) {
                    DB::table('reserva_equipamiento')->insert([
                        'actividad_id'    => ->id,
                        'equipamiento_id' => ,
                        'cantidad'        => 1,
                        'hora_inicio'     => ->hora_inicio,
                        'hora_fin'        => ->hora_fin,
                        'estado'          => 'confirmada',
                        'created_at'      => now(),
                        'updated_at'      => now(),
                    ]);
                }
            }

            return response()->json([
                'message' => 'Actividad académica registrada exitosamente.',
                'data'    => new ActividadResource(
                    ->load([
                        'responsable',
                        'docente',
                        'reservasEspacio.espacio',
                        'reservasEquipamiento.equipamiento'
                    ])
                )
            ], 201);
        });
    }

    /**
     * GET /api/v1/actividades/{id}
     */
    public function show(): JsonResponse
    {
         = Actividad::with([
            'responsable',
            'docente',
            'reservasEspacio.espacio',
            'reservasEquipamiento.equipamiento'
        ])->findOrFail();

        return response()->json([
            'data' => new ActividadResource()
        ]);
    }

    /**
     * PUT/PATCH /api/v1/actividades/{id}
     */
    public function update(ActividadRequest , ): JsonResponse
    {
        return DB::transaction(function () use (, ) {
             = Actividad::findOrFail();
             = ->validated();

            ->update();

            if (->has('espacio_id')) {
                 = ->input('espacio_id');
                 = ->fecha;
                 = Carbon::parse("{} {->hora_inicio}");
                 = Carbon::parse("{} {->hora_fin}");

                DB::table('reserva_espacio')
                    ->where('actividad_id', ->id)
                    ->delete();

                if () {
                    DB::table('reserva_espacio')->insert([
                        'actividad_id' => ->id,
                        'espacio_id'   => ,
                        'hora_inicio'  => ,
                        'hora_fin'     => ,
                        'estado'       => 'confirmada',
                        'created_at'   => now(),
                        'updated_at'   => now(),
                    ]);
                }
            }

            return response()->json([
                'message' => 'Actividad actualizada exitosamente.',
                'data'    => new ActividadResource(
                    ->fresh([
                        'responsable',
                        'docente',
                        'reservasEspacio.espacio',
                        'reservasEquipamiento.equipamiento'
                    ])
                )
            ]);
        });
    }

    /**
     * DELETE /api/v1/actividades/{id}
     */
    public function destroy(): JsonResponse
    {
        return DB::transaction(function () use () {
             = Actividad::findOrFail();

            DB::table('reserva_espacio')->where('actividad_id', ->id)->delete();
            DB::table('reserva_equipamiento')->where('actividad_id', ->id)->delete();
            ->delete();

            return response()->json([
                'message' => 'Actividad eliminada exitosamente.'
            ]);
        });
    }
}
