<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ReservaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $rules = [
            'actividad_id'      => 'sometimes|exists:actividades,id',
            'espacio_id'        => 'sometimes|exists:espacios,id',
            'fecha_hora_inicio' => 'required|date',
            'fecha_hora_fin'    => 'required|date|after:fecha_hora_inicio',
            'estado'            => 'sometimes|in:pendiente,confirmada,programada,rechazada,cancelada',
            'equipamiento_ids'  => 'nullable|array',
            'equipamiento_ids.*' => 'exists:equipamiento,id',
            'observaciones'     => 'nullable|string'
        ];

        // En la creación (POST) exigimos que sea al menos a partir de hoy (permitiendo reservas del mismo día)
        if ($this->isMethod('post')) {
            $rules['fecha_hora_inicio'] = 'required|date|after_or_equal:today';
        }

        return $rules;
    }
}
