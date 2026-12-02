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
    public function index(Request $request): JsonResponse
    {
        try {
            $query = Actividad::query();

            if ($request->has('estado') && !empty($request->query('estado'))) {
                $query->where('estado', $request->query('estado'));
            }

            if ($request->has('tipo') && !empty($request->query('tipo'))) {
                $query->where('tipo', $request->query('tipo'));
            }

            if ($request->has('docente_id') && !empty($request->query('docente_id'))) {
                $docId = $request->query('docente_id');
                $query->where('responsable_id', $docId);
            }

            if ($request->has('search') && !empty($request->query('search'))) {
                $search = $request->query('search');
                $query->where('nombre', 'like', "%{$search}%");
            }

            $actividades = $query->orderBy('fecha', 'desc')->orderBy('hora_inicio', 'asc')->get();

            return response()->json([
                'data' => ActividadResource::collection($actividades)
            ]);
        } catch (\Throwable $e) {
            $actividades = Actividad::all();
            return response()->json([
                'data' => ActividadResource::collection($actividades)
            ]);
        }
    }

    public function store(ActividadRequest $request): JsonResponse
    {
        $data = $request->validated();
        if (!isset($data['responsable_id']) && !isset($data['docente_id'])) {
            $data['responsable_id'] = $request->user()?->id ?? 1;
        } elseif (isset($data['docente_id']) && !isset($data['responsable_id'])) {
            $data['responsable_id'] = $data['docente_id'];
        }

        $actividad = Actividad::create($data);

        return response()->json([
            'message' => 'Actividad académica registrada exitosamente',
            'data' => new ActividadResource($actividad)
        ], 201);
    }

    public function show($id): JsonResponse
    {
        $actividad = Actividad::findOrFail($id);

        return response()->json([
            'data' => new ActividadResource($actividad)
        ]);
    }

    public function update(ActividadRequest $request, $id): JsonResponse
    {
        $actividad = Actividad::findOrFail($id);
        $data = $request->validated();

        // Regla de reactivación automática
        if ($actividad->estado === 'cancelada' && !isset($data['estado'])) {
            $data['estado'] = 'programada';
        }

        $actividad->update($data);

        return response()->json([
            'message' => 'Actividad actualizada exitosamente',
            'data' => new ActividadResource($actividad)
        ]);
    }

    public function destroy($id): JsonResponse
    {
        $actividad = Actividad::findOrFail($id);
        $actividad->delete();

        return response()->json([
            'message' => 'Actividad eliminada exitosamente'
        ]);
    }
}
