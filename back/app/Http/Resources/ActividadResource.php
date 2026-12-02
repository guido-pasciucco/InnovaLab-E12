<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ActividadResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'                      => $this->id,
            'nombre'                  => $this->nombre,
            'tipo'                    => $this->tipo,
            'descripcion'             => $this->descripcion ?? null,
            'cantidad_alumnos'        => $this->cantidad_alumnos ?? $this->participantes_estimados ?? 0,
            'participantes_estimados' => $this->participantes_estimados ?? $this->cantidad_alumnos ?? 0,
            'estado'                  => $this->estado,
            'docente'                 => new UserResource($this->whenLoaded('docente', $this->docente, $this->responsable)),
            'responsable'             => new UserResource($this->whenLoaded('responsable', $this->responsable, $this->docente)),
            'reservas'                => ReservaResource::collection($this->whenLoaded('reservas', $this->reservas, $this->reservasEspacio)),
            'created_at'              => $this->created_at?->toIso8601String(),
            'updated_at'              => $this->updated_at?->toIso8601String(),
        ];
    }
}
