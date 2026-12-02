<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Reserva;
use App\Http\Requests\ReservaRequest;
use App\Http\Resources\ReservaResource;
use App\Services\ConflictService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class ReservaController extends Controller
{
    protected ConflictService ;

    public function __construct(ConflictService )
    {
        ->conflictService = ;
    }

    public function index(Request ): JsonResponse
    {
         = Reserva::query();

        if (->has('espacio_id')) {
            ->where('espacio_id', ->query('espacio_id'));
        }

        if (->has('actividad_id')) {
            ->where('actividad_id', ->query('actividad_id'));
        }

        if (->has('estado')) {
            ->where('estado', ->query('estado'));
        }

        if (->has('fecha')) {
            ->whereDate('fecha_hora_inicio', ->query('fecha'));
        }

         = ->with(['espacio', 'actividad', 'equipamientos', 'solicitante'])->get();

        return response()->json([
            'data' => ReservaResource::collection()
        ]);
    }

    public function store(ReservaRequest ): JsonResponse
    {
         = ->validated();
         = ['equipamiento_ids'] ?? [];

        // Validar disponibilidad sin solapamiento
         = ->conflictService->verificarDisponibilidad(
            ['espacio_id'],
            ['fecha_hora_inicio'],
            ['fecha_hora_fin'],
            
        );

        if (['tiene_conflicto']) {
            return response()->json([
                'message' => 'No se puede procesar la reserva debido a conflictos de horarios.',
                'errors' => ['errores'],
                'conflictos' => ['conflictos_detectados']
            ], 422);
        }

        ['usuario_solicitante_id'] = ->user()?->id ?? 1;
        ['estado'] = ['estado'] ?? 'confirmada';

         = Reserva::create();

        if (!empty()) {
            ->equipamientos()->sync();
        }

        return response()->json([
            'message' => 'Reserva creada exitosamente',
            'data' => new ReservaResource(->load(['espacio', 'actividad', 'equipamientos']))
        ], 201);
    }

    public function show(): JsonResponse
    {
         = Reserva::with(['espacio', 'actividad', 'equipamientos', 'solicitante'])->findOrFail();

        return response()->json([
            'data' => new ReservaResource()
        ]);
    }

    public function update(ReservaRequest , ): JsonResponse
    {
         = Reserva::findOrFail();
         = ->validated();
         = ['equipamiento_ids'] ?? [];

        // Regla de reactivación automática:
        // Si la reserva estaba cancelada y se edita sin enviar explícitamente un nuevo 'estado', reactivar a 'confirmada'
        if (->estado === 'cancelada' && !isset(['estado'])) {
            ['estado'] = 'confirmada';
        }

        // Validar disponibilidad ignorando la reserva actual
         = ->conflictService->verificarDisponibilidad(
            ['espacio_id'] ?? ->espacio_id,
            ['fecha_hora_inicio'] ?? ->fecha_hora_inicio,
            ['fecha_hora_fin'] ?? ->fecha_hora_fin,
            ,
            ->id
        );

        if (['tiene_conflicto']) {
            return response()->json([
                'message' => 'Conflicto de disponibilidad al actualizar la reserva.',
                'errors' => ['errores'],
                'conflictos' => ['conflictos_detectados']
            ], 422);
        }

        ->update();

        if (isset(['equipamiento_ids'])) {
            ->equipamientos()->sync();
        }

        return response()->json([
            'message' => 'Reserva actualizada exitosamente',
            'data' => new ReservaResource(->load(['espacio', 'actividad', 'equipamientos']))
        ]);
    }

    public function destroy(): JsonResponse
    {
         = Reserva::findOrFail();
        ->update(['estado' => 'cancelada']);

        return response()->json([
            'message' => 'Reserva cancelada exitosamente'
        ]);
    }
}
