<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Str;
use App\Models\Espacio;
use App\Models\Equipamiento;

class AlertaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        // 1. Resolver el recurso asociado (espacio o equipamiento)
        $espacio = null;
        $equipamiento = null;

        if (isset($this->espacio_id) && $this->espacio_id) {
            $espacio = Espacio::find($this->espacio_id);
        } elseif (isset($this->referencia_tipo) && $this->referencia_tipo === 'espacio' && isset($this->referencia_id)) {
            $espacio = Espacio::find($this->referencia_id);
        }

        if (isset($this->equipamiento_id) && $this->equipamiento_id) {
            $equipamiento = Equipamiento::find($this->equipamiento_id);
        } elseif (isset($this->referencia_tipo) && $this->referencia_tipo === 'equipamiento' && isset($this->referencia_id)) {
            $equipamiento = Equipamiento::find($this->referencia_id);
        }

        // 2. Determinar el nombre y tipo del recurso formateado
        $recursoNombre = 'Sistema';
        $recursoTipo = 'General';

        if ($equipamiento) {
            $recursoNombre = Str::title($equipamiento->nombre) . ($equipamiento->numero_identificacion ? ' (' . $equipamiento->numero_identificacion . ')' : '');
            $recursoTipo = 'Equipamiento';
        } elseif ($espacio) {
            $recursoNombre = Str::title($espacio->nombre);
            $recursoTipo = 'Espacio';
        }

        // 3. Formatear tipo de alerta para UI
        $tipoMap = [
            'incidencia'           => 'Incidencia Técnica',
            'mantenimiento'        => 'Mantenimiento Programado',
            'equipo_desplazado'    => 'Equipo Desplazado',
            'conflicto_reserva'    => 'Solapamiento de Horario',
            'solapamiento_horario' => 'Solapamiento de Horario',
            'capacidad_excedida'   => 'Capacidad Excedida',
            'sistema'              => 'Notificación del Sistema',
        ];

        $tipoFormateado = $tipoMap[$this->tipo] ?? Str::title(str_replace('_', ' ', $this->tipo ?? 'Alerta'));

        // 4. Formatear estado para UI
        $estadoMap = [
            'activa'    => 'Activa',
            'pendiente' => 'Pendiente',
            'resuelta'  => 'Resuelta',
            'leida'     => 'Leída',
        ];

        $estadoFormateado = $estadoMap[$this->estado] ?? Str::title($this->estado ?? 'Pendiente');

        // 5. Formatear fecha legible
        $fechaRaw = $this->fecha ?? $this->created_at;
        $fechaFormateada = $fechaRaw ? (is_string($fechaRaw) ? date('d/m/Y H:i', strtotime($fechaRaw)) : $fechaRaw->format('d/m/Y H:i')) : date('d/m/Y H:i');

        return [
            'id'                  => $this->id,
            'mensaje'             => $this->mensaje,
            'tipo'                => $this->tipo,
            'tipo_formateado'     => $tipoFormateado,
            'estado'              => $this->estado,
            'estado_formateado'   => $estadoFormateado,
            'recurso_nombre'      => $recursoNombre,
            'recurso_tipo'        => $recursoTipo,
            'fecha'               => is_string($fechaRaw) ? $fechaRaw : $fechaRaw?->toIso8601String(),
            'fecha_formateada'    => $fechaFormateada,
            'espacio'             => $espacio ? [
                'id'        => $espacio->id,
                'nombre'    => Str::title($espacio->nombre),
                'ubicacion' => $espacio->ubicacion,
                'estado'    => $espacio->estado,
            ] : null,
            'equipamiento'        => $equipamiento ? [
                'id'                    => $equipamiento->id,
                'nombre'                => Str::title($equipamiento->nombre),
                'numero_identificacion' => $equipamiento->numero_identificacion,
                'categoria'             => $equipamiento->categoria,
                'estado'                => $equipamiento->estado,
            ] : null,
            'created_at'          => is_string($this->created_at) ? $this->created_at : $this->created_at?->toIso8601String(),
            'updated_at'          => is_string($this->updated_at) ? $this->updated_at : $this->updated_at?->toIso8601String(),
        ];
    }
}
