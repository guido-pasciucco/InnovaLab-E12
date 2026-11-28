<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Alerta;
use App\Models\Espacio;
use App\Models\Equipamiento;
use App\Http\Resources\AlertaResource;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

class AlertaController extends Controller
{
    /**
     * GET /api/v1/alertas
     * Devuelve las alertas formateadas y listas para mostrar en la UI de React.
     */
    public function index(Request ): AnonymousResourceCollection
    {
         = Alerta::query();

        if (->has('estado') && !empty(->query('estado'))) {
            ->where('estado', ->query('estado'));
        }

        if (->has('tipo') && !empty(->query('tipo'))) {
            ->where('tipo', ->query('tipo'));
        }

        if (->has('search') && !empty(->query('search'))) {
             = ->query('search');
            ->where('mensaje', 'like', "%{}%");
        }

         = ->latest()->get();

        // Fallback: Si no hay alertas en la tabla 'alerta' pero existen conflictos no resueltos
        if (->isEmpty() && DB::schema()->hasTable('conflicto')) {
             = DB::table('conflicto')
                ->where('resuelto', false)
                ->latest()
                ->get();

             = ->map(function () {
                 = new Alerta();
                ->id = ->id;
                ->tipo = ->tipo ?? 'conflicto_reserva';
                ->referencia_tipo = ->espacio_id ? 'espacio' : (->equipamiento_id ? 'equipamiento' : 'reserva');
                ->referencia_id = ->espacio_id ?? ->equipamiento_id ?? ->reserva_espacio_id ?? 0;
                ->espacio_id = ->espacio_id ?? null;
                ->equipamiento_id = ->equipamiento_id ?? null;
                ->mensaje = ->descripcion ?? 'Conflicto detectado en el sistema';
                ->estado = 'activa';
                ->created_at = ->created_at ?? ->fecha_detectado ?? now();
                return ;
            });
        }

        return AlertaResource::collection();
    }

    /**
     * POST /api/v1/alertas
     */
    public function store(Request ): JsonResponse
    {
         = ->validate([
            'tipo'            => 'required|string|max:100',
            'mensaje'         => 'required|string|max:500',
            'referencia_tipo' => 'nullable|string|in:espacio,equipamiento,conflicto,reserva',
            'referencia_id'   => 'nullable|integer',
            'espacio_id'      => 'nullable|exists:espacios,id',
            'equipamiento_id' => 'nullable|exists:equipamiento,id',
            'estado'          => 'sometimes|in:activa,pendiente,resuelta',
        ]);

         = Alerta::create([
            'tipo'            => ['tipo'],
            'mensaje'         => ['mensaje'],
            'referencia_tipo' => ['referencia_tipo'] ?? (['espacio_id'] ? 'espacio' : (['equipamiento_id'] ? 'equipamiento' : null)),
            'referencia_id'   => ['referencia_id'] ?? (['espacio_id'] ?? ['equipamiento_id'] ?? null),
            'espacio_id'      => ['espacio_id'] ?? null,
            'equipamiento_id' => ['equipamiento_id'] ?? null,
            'estado'          => ['estado'] ?? 'activa',
            'fecha'           => now(),
        ]);

        return response()->json([
            'message' => 'Alerta creada correctamente',
            'data'    => new AlertaResource(),
        ], 201);
    }

    /**
     * GET /api/v1/alertas/{id}
     */
    public function show(): JsonResponse
    {
         = Alerta::findOrFail();
        return response()->json([
            'data' => new AlertaResource()
        ]);
    }

    /**
     * PUT/PATCH /api/v1/alertas/{alerta}
     */
    public function update(Request , ): JsonResponse
    {
         = Alerta::findOrFail();

         = ->validate([
            'estado'  => 'required|string|in:activa,pendiente,resuelta,leida',
            'mensaje' => 'sometimes|string',
        ]);

        ->update();

        if (['estado'] === 'resuelta') {
            ->fecha_resolucion = now();
            ->save();

            // Liberar recursos asociados al resolver la alerta
            if (->espacio_id) {
                Espacio::where('id', ->espacio_id)->update(['estado' => 'disponible']);
            } elseif (->referencia_tipo === 'espacio' && ->referencia_id) {
                Espacio::where('id', ->referencia_id)->update(['estado' => 'disponible']);
            }

            if (->equipamiento_id) {
                Equipamiento::where('id', ->equipamiento_id)->update(['estado' => 'disponible']);
            } elseif (->referencia_tipo === 'equipamiento' && ->referencia_id) {
                Equipamiento::where('id', ->referencia_id)->update(['estado' => 'disponible']);
            }
        }

        return response()->json([
            'message' => 'Estado de alerta actualizado correctamente',
            'data'    => new AlertaResource(),
        ]);
    }

    /**
     * PUT /api/v1/alertas/{id}/resolver
     */
    public function resolver(): JsonResponse
    {
        return ->update(new Request(['estado' => 'resuelta']), );
    }

    /**
     * DELETE /api/v1/alertas/{id}
     */
    public function destroy(): JsonResponse
    {
         = Alerta::findOrFail();
        ->delete();

        return response()->json([
            'message' => 'Alerta eliminada correctamente'
        ]);
    }
}
