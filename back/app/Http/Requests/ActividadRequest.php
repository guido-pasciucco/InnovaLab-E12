<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ActividadRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'nombre'            => 'required|string|max:255',
            'tipo'              => 'required|string|max:100',
            'descripcion'       => 'nullable|string',
            'cantidad_alumnos'  => 'sometimes|integer|min:1',
            'participantes_estimados' => 'sometimes|integer|min:1',
            'docente_id'        => 'sometimes|exists:usuarios,id',
            'responsable_id'    => 'sometimes|exists:usuarios,id',
            'estado'            => 'sometimes|in:programada,planificada,en_curso,finalizada,cancelada'
        ];
    }
}
