<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Actividad;
use App\Http\Requests\ActividadRequest;
use App\Http\Resources\ActividadResource;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Carbon\Carbon;

class ActividadController extends Controller
{
    /**
     * Actualiza automáticamente los estados de las actividades según la fecha y hora actual.
     * - 'finalizada': si ya pasó la fecha o superó la hora_fin.
     * - 'en_curso': si la fecha es hoy y la hora actual está entre hora_inicio y hora_fin.
     */
    protected function actualizarEstadosAutomaticos(): void
    {
        try {
            $now = Carbon::now();
            $today = $now->toDateString();
            $timeNow = $now->toTimeString();

            // 1. Marcar como 'finalizada' si la fecha o el horario ya concluyó
            Actividad::whereNotIn('estado', ['cancelada', 'finalizada'])
                ->where(function ($query) use ($today, $timeNow) {
                    $query->where('fecha', '<', $today)
                          ->orWhere(function ($q) use ($today, $timeNow) {
                              $q->where('fecha', $today)
                                ->where('hora_fin', '<', $timeNow);
                          });
                })
                ->update(['estado' => 'finalizada']);

            // 2. Marcar como 'en_curso' si la fecha es hoy y está dentro del rango horario
            Actividad::where('estado', 'programada')
                ->where('fecha', $today)
                ->where('hora_inicio', '<=', $timeNow)
                ->where('hora_fin', '>=', $timeNow)
                ->update(['estado' => 'en_curso']);
        } catch (\Throwable $e) {
            // Silencioso para evitar romper consultas ante cualquier imprevisto
        }
    }

    public function index(Request $request): JsonResponse
    {
        $this->actualizarEstadosAutomaticos();

        $query = Actividad::query();

        if ($request->has('estado') && !empty($request->query('estado'))) {
            $query->where('estado', $request->query('estado'));
        }

        if ($request->has('tipo') && !empty($request->query('tipo'))) {
            $query->where('tipo', $request->query('tipo'));
        }

        if ($request->has('docente_id') && !empty($request->query('docente_id'))) {
            $query->where('docente_id', $request->query('docente_id'));
        }

        if ($request->has('search') && !empty($request->query('search'))) {
            $search = $request->query('search');
            $query->where('nombre', 'like', "%{$search}%");
        }

        $actividades = $query->with(['docente', 'reservas.espacio'])
            ->orderBy('fecha', 'desc')
            ->orderBy('hora_inicio', 'asc')
            ->get();

        return response()->json([
            'data' => ActividadResource::collection($actividades)
        ]);
    }

    public function store(ActividadRequest $request): JsonResponse
    {
        $data = $request->validated();
        if (!isset($data['docente_id']) && $request->user()) {
            $data['docente_id'] = $request->user()->id;
        }

        $actividad = Actividad::create($data);

        return response()->json([
            'message' => 'Actividad académica registrada exitosamente',
            'data' => new ActividadResource($actividad)
        ], 201);
    }

    public function show($id): JsonResponse
    {
        $this->actualizarEstadosAutomaticos();

        $actividad = Actividad::with(['docente', 'reservas.espacio', 'reservas.equipamientos'])->findOrFail($id);

        return response()->json([
            'data' => new ActividadResource($actividad)
        ]);
    }

    public function update(ActividadRequest $request, $id): JsonResponse
    {
        $actividad = Actividad::findOrFail($id);
        $actividad->update($request->validated());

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
