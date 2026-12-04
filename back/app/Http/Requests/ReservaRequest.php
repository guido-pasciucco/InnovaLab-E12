<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ReservaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('estado') && is_string($this->estado)) {
            $estado = strtolower(trim($this->estado));
            $map = [
                'programado'  => 'confirmada',
                'confirmado'  => 'confirmada',
                'cancelado'   => 'cancelada',
                'pendiente'   => 'pendiente',
                'rechazado'   => 'rechazada',
                'planificada' => 'confirmada',
                'activa'      => 'confirmada',
                'aprobada'    => 'confirmada',
                'aprobado'    => 'confirmada',
            ];
            $this->merge([
                'estado' => $map[$estado] ?? $estado
            ]);
        }
    }

    public function rules(): array
    {
        $rules = [
            'actividad_id'      => 'sometimes|exists:actividades,id',
            'espacio_id'        => 'sometimes|exists:espacios,id',
            'fecha_hora_inicio' => 'required|date',
            'fecha_hora_fin'    => 'required|date|after:fecha_hora_inicio',
            'estado'            => 'sometimes|nullable|string|in:pendiente,confirmada,programada,planificada,en_curso,finalizada,rechazada,cancelada,activa,aprobada,completada,solicitada,cancelado,confirmado,programado',
            'equipamiento_ids'  => 'nullable|array',
            'equipamiento_ids.*' => 'exists:equipamiento,id',
            'observaciones'     => 'nullable|string'
        ];

        if ($this->isMethod('post')) {
            $rules['fecha_hora_inicio'] = 'required|date|after_or_equal:today';
        }

        return $rules;
    }
}
