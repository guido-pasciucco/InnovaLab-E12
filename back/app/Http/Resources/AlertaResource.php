<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Models\Espacio;
use App\Models\Equipamiento;
use Illuminate\Support\Str;

class AlertaResource extends JsonResource
{
    public function toArray(Request ): array
    {
        // 1. Resolver entidad de espacio o equipamiento
         = null;
         = null;

        if (->espacio_id) {
             = Espacio::find(->espacio_id);
        } elseif (->referencia_tipo === 'espacio' && ->referencia_id) {
             = Espacio::find(->referencia_id);
        }

        if (->equipamiento_id) {
             = Equipamiento::find(->equipamiento_id);
        } elseif (->referencia_tipo === 'equipamiento' && ->referencia_id) {
             = Equipamiento::find(->referencia_id);
        }

        // 2. Determinar el nombre y tipo del recurso formateado
         = 'Sistema';
         = 'General';

        if () {
             = Str::title(->nombre) . (->numero_identificacion ? ' (' . ->numero_identificacion . ')' : '');
             = 'Equipamiento';
        } elseif () {
             = Str::title(->nombre);
             = 'Espacio';
        }

        // 3. Formatear tipo de alerta para UI
         = [
            'incidencia'        => 'Incidencia Técnica',
            'mantenimiento'     => 'Mantenimiento Programado',
            'equipo_desplazado' => 'Equipo Desplazado',
            'conflicto_reserva' => 'Solapamiento de Horario',
            'solapamiento_horario' => 'Solapamiento de Horario',
            'capacidad_excedida' => 'Capacidad Excedida',
            'sistema'           => 'Notificación del Sistema',
        ];

         = [->tipo] ?? Str::title(str_replace('_', ' ', ->tipo));

        // 4. Formatear estado para UI
         = [
            'activa'    => 'Activa',
            'pendiente' => 'Pendiente',
            'resuelta'  => 'Resuelta',
            'leida'     => 'Leída',
        ];

         = [->estado] ?? Str::title(->estado);

        // 5. Formatear fecha legible
         = ->fecha ?? ->created_at;
         =  ? ->format('d/m/Y H:i') : now()->format('d/m/Y H:i');

        return [
            'id'                  => ->id,
            'mensaje'             => ->mensaje,
            'tipo'                => ->tipo,
            'tipo_formateado'     => ,
            'estado'              => ->estado,
            'estado_formateado'   => ,
            'recurso_nombre'      => ,
            'recurso_tipo'        => ,
            'fecha'               => ?->toIso8601String(),
            'fecha_formateada'    => ,
            'espacio'             =>  ? [
                'id'        => ->id,
                'nombre'    => Str::title(->nombre),
                'ubicacion' => ->ubicacion,
                'estado'    => ->estado,
            ] : null,
            'equipamiento'        =>  ? [
                'id'                    => ->id,
                'nombre'                => Str::title(->nombre),
                'numero_identificacion' => ->numero_identificacion,
                'categoria'             => ->categoria,
                'estado'                => ->estado,
            ] : null,
            'created_at'          => ->created_at?->toIso8601String(),
            'updated_at'          => ->updated_at?->toIso8601String(),
        ];
    }
}
