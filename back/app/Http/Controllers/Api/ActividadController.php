<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Actividad;
use App\Http\Requests\ActividadRequest;
use App\Http\Resources\ActividadResource;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class ActividadController extends Controller
{
    public function index(Request ): JsonResponse
    {
        try {
             = Actividad::query();

            if (->has('estado') && !empty(->query('estado'))) {
                ->where('estado', ->query('estado'));
            }

            if (->has('tipo') && !empty(->query('tipo'))) {
                ->where('tipo', ->query('tipo'));
            }

            if (->has('docente_id') && !empty(->query('docente_id'))) {
                 = ->query('docente_id');
                ->where('responsable_id', );
            }

            if (->has('search') && !empty(->query('search'))) {
                 = ->query('search');
                ->where('nombre', 'like', "%{}%");
            }

             = ->orderBy('fecha', 'desc')->orderBy('hora_inicio', 'asc')->get();

            return response()->json([
                'data' => ActividadResource::collection()
            ]);
        } catch (\Throwable ) {
             = Actividad::all();
            return response()->json([
                'data' => ActividadResource::collection()
            ]);
        }
    }

    public function store(ActividadRequest ): JsonResponse
    {
         = ->validated();
        if (!isset(['responsable_id']) && !isset(['docente_id'])) {
            ['responsable_id'] = ->user()?->id ?? 1;
        } elseif (isset(['docente_id']) && !isset(['responsable_id'])) {
            ['responsable_id'] = ['docente_id'];
        }

         = Actividad::create();

        return response()->json([
            'message' => 'Actividad académica registrada exitosamente',
            'data' => new ActividadResource()
        ], 201);
    }

    public function show(): JsonResponse
    {
         = Actividad::findOrFail();

        return response()->json([
            'data' => new ActividadResource()
        ]);
    }

    public function update(ActividadRequest , ): JsonResponse
    {
         = Actividad::findOrFail();
         = ->validated();

        // Regla de reactivación automática:
        // Si la actividad estaba cancelada y se edita sin enviar un nuevo 'estado', reactivar a 'programada'
        if (->estado === 'cancelada' && !isset(['estado'])) {
            ['estado'] = 'programada';
        }

        ->update();

        return response()->json([
            'message' => 'Actividad actualizada exitosamente',
            'data' => new ActividadResource()
        ]);
    }

    public function destroy(): JsonResponse
    {
         = Actividad::findOrFail();
        ->delete();

        return response()->json([
            'message' => 'Actividad eliminada exitosamente'
        ]);
    }
}
