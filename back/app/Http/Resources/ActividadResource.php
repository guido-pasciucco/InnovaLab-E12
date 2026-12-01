<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ActividadResource extends JsonResource
{
    public function toArray(Request ): array
    {
         = ->whenLoaded('responsable') 
            ?? ->whenLoaded('docente') 
            ?? ->responsable;

         = ->reservasEspacio?->first();
         = ?->espacio;

        return [
            'id'                      => ->id,
            'nombre'                  => ->nombre,
            'tipo'                    => ->tipo,
            'fecha'                   => ->fecha,
            'hora_inicio'             => ->hora_inicio,
            'hora_fin'                => ->hora_fin,
            'participantes_estimados' => ->participantes_estimados,
            'cantidad_alumnos'        => ->participantes_estimados,
            'estado'                  => ->estado,
            'docente'                 =>  ? [
                'id'     => ->id,
                'nombre' => ->nombre,
                'email'  => ->email,
            ] : null,
            'responsable'             =>  ? [
                'id'     => ->id,
                'nombre' => ->nombre,
                'email'  => ->email,
            ] : null,
            'espacio_id'              => ?->id,
            'espacio_nombre'          => ?->nombre,
            'espacio'                 =>  ? [
                'id'        => ->id,
                'nombre'    => ->nombre,
                'ubicacion' => ->ubicacion,
            ] : null,
            'reservas'                => ->reservasEspacio ? ->reservasEspacio->map(function () {
                return [
                    'id'          => ->id,
                    'espacio_id'  => ->espacio_id,
                    'hora_inicio' => ->hora_inicio,
                    'hora_fin'    => ->hora_fin,
                    'estado'      => ->estado,
                    'espacio'     => ->espacio ? [
                        'id'     => ->espacio->id,
                        'nombre' => ->espacio->nombre,
                    ] : null,
                ];
            }) : [],
            'created_at'              => ->created_at?->toIso8601String(),
            'updated_at'              => ->updated_at?->toIso8601String(),
        ];
    }
}
