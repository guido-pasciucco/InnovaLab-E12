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
use Illuminate\Support\Facades\Schema;

class AlertaController extends Controller
{
    /**
     * GET /api/v1/alertas
     * Devuelve las alertas formateadas y listas para mostrar en la UI de React.
     * Soporta filtro ?estado=activa o ?estado=pendiente
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Alerta::query();

        if ($request->has('estado') && !empty($request->query('estado'))) {
            $query->where('estado', $request->query('estado'));
        }

        if ($request->has('tipo') && !empty($request->query('tipo'))) {
            $query->where('tipo', $request->query('tipo'));
        }

        if ($request->has('search') && !empty($request->query('search'))) {
            $search = $request->query('search');
            $query->where('mensaje', 'like', "%{$search}%");
        }

        $alertas = $query->orderBy('created_at', 'desc')->get();

        // Fallback: Si no hay alertas registradas pero existen conflictos no resueltos
        if ($alertas->isEmpty() && Schema::hasTable('conflicto')) {
            $conflictos = DB::table('conflicto')
                ->where('resuelto', false)
                ->orderBy('created_at', 'desc')
                ->get();

            $alertas = $conflictos->map(function ($c) {
                $alerta = new Alerta();
                $alerta->id = $c->id;
                $alerta->tipo = $c->tipo ?? 'conflicto_reserva';
                $alerta->referencia_tipo = isset($c->espacio_id) ? 'espacio' : (isset($c->equipamiento_id) ? 'equipamiento' : 'reserva');
                $alerta->referencia_id = $c->espacio_id ?? $c->equipamiento_id ?? $c->reserva_espacio_id ?? 0;
                $alerta->espacio_id = $c->espacio_id ?? null;
                $alerta->equipamiento_id = $c->equipamiento_id ?? null;
                $alerta->mensaje = $c->descripcion ?? 'Conflicto detectado en el sistema';
                $alerta->estado = 'activa';
                $alerta->created_at = $c->created_at ?? $c->fecha_detectado ?? now();
                return $alerta;
            });
        }

        return AlertaResource::collection($alertas);
    }

    /**
     * GET /api/v1/alertas/activas
     * Ruta optimizada para la burbuja / badge de notificaciones en el Frontend.
     * Devuelve el total de alertas activas y la lista formateada.
     */
    public function activas(Request $request): JsonResponse
    {
        $alertas = Alerta::whereIn('estado', ['activa', 'pendiente'])
            ->orderBy('created_at', 'desc')
            ->get();

        // Fallback: Si no hay alertas en la tabla 'alerta' pero hay conflictos en 'conflicto'
        if ($alertas->isEmpty() && Schema::hasTable('conflicto')) {
            $conflictos = DB::table('conflicto')
                ->where('resuelto', false)
                ->orderBy('created_at', 'desc')
                ->get();

            $alertas = $conflictos->map(function ($c) {
                $alerta = new Alerta();
                $alerta->id = $c->id;
                $alerta->tipo = $c->tipo ?? 'conflicto_reserva';
                $alerta->referencia_tipo = isset($c->espacio_id) ? 'espacio' : (isset($c->equipamiento_id) ? 'equipamiento' : 'reserva');
                $alerta->referencia_id = $c->espacio_id ?? $c->equipamiento_id ?? $c->reserva_espacio_id ?? 0;
                $alerta->espacio_id = $c->espacio_id ?? null;
                $alerta->equipamiento_id = $c->equipamiento_id ?? null;
                $alerta->mensaje = $c->descripcion ?? 'Conflicto detectado en el sistema';
                $alerta->estado = 'activa';
                $alerta->created_at = $c->created_at ?? $c->fecha_detectado ?? now();
                return $alerta;
            });
        }

        $coleccion = AlertaResource::collection($alertas);

        return response()->json([
            'total'         => $alertas->count(),
            'total_activas' => $alertas->count(),
            'data'          => $coleccion,
        ]);
    }

    /**
     * POST /api/v1/alertas
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'tipo'            => 'required|string|max:100',
            'mensaje'         => 'required|string|max:500',
            'referencia_tipo' => 'nullable|string|in:espacio,equipamiento,conflicto,reserva',
            'referencia_id'   => 'nullable|integer',
            'espacio_id'      => 'nullable|exists:espacios,id',
            'equipamiento_id' => 'nullable|exists:equipamiento,id',
            'estado'          => 'sometimes|in:activa,pendiente,resuelta',
        ]);

        $alerta = Alerta::create([
            'tipo'            => $validated['tipo'],
            'mensaje'         => $validated['mensaje'],
            'referencia_tipo' => $validated['referencia_tipo'] ?? ($validated['espacio_id'] ? 'espacio' : ($validated['equipamiento_id'] ? 'equipamiento' : null)),
            'referencia_id'   => $validated['referencia_id'] ?? ($validated['espacio_id'] ?? $validated['equipamiento_id'] ?? null),
            'espacio_id'      => $validated['espacio_id'] ?? null,
            'equipamiento_id' => $validated['equipamiento_id'] ?? null,
            'estado'          => $validated['estado'] ?? 'activa',
            'fecha'           => now(),
        ]);

        return response()->json([
            'message' => 'Alerta creada correctamente',
            'data'    => new AlertaResource($alerta),
        ], 201);
    }

    /**
     * GET /api/v1/alertas/{id}
     */
    public function show($id): JsonResponse
    {
        $alerta = Alerta::findOrFail($id);
        return response()->json([
            'data' => new AlertaResource($alerta)
        ]);
    }

    /**
     * PUT/PATCH /api/v1/alertas/{id}
     */
    public function update(Request $request, $id): JsonResponse
    {
        $alerta = Alerta::findOrFail($id);

        $validated = $request->validate([
            'estado'  => 'required|string|in:activa,pendiente,resuelta,leida,ignorada',
            'mensaje' => 'sometimes|string|max:500',
        ]);

        $alerta->update($validated);

        // Camino inverso: Si pasa a 'resuelta', liberar el recurso
        if (isset($validated['estado']) && $validated['estado'] === 'resuelta') {
            if ($alerta->espacio_id) {
                Espacio::where('id', $alerta->espacio_id)->update(['estado' => 'disponible']);
            }
            if ($alerta->equipamiento_id) {
                Equipamiento::where('id', $alerta->equipamiento_id)->update(['estado' => 'disponible']);
            }
        }

        return response()->json([
            'message' => 'Estado de alerta actualizado correctamente',
            'data'    => new AlertaResource($alerta),
        ]);
    }

    /**
     * PUT /api/v1/alertas/{id}/resolver
     */
    public function resolver($id): JsonResponse
    {
        $alerta = Alerta::findOrFail($id);

        $alerta->update([
            'estado'           => 'resuelta',
            'fecha_resolucion' => now(),
            'updated_at'       => now(),
        ]);

        if ($alerta->espacio_id) {
            Espacio::where('id', $alerta->espacio_id)->update(['estado' => 'disponible']);
        }

        if ($alerta->equipamiento_id) {
            Equipamiento::where('id', $alerta->equipamiento_id)->update(['estado' => 'disponible']);
        }

        return response()->json([
            'message' => 'Alerta resuelta correctamente',
            'data'    => new AlertaResource($alerta),
        ]);
    }

    /**
     * DELETE /api/v1/alertas/{id}
     */
    public function destroy($id): JsonResponse
    {
        $alerta = Alerta::findOrFail($id);
        $alerta->delete();

        return response()->json([
            'message' => 'Alerta eliminada correctamente',
        ]);
    }
}
