<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ActividadRequest extends FormRequest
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
                'confirmada'  => 'programada',
                'confirmado'  => 'programada',
                'programado'  => 'programada',
                'cancelado'   => 'cancelada',
                'planificada' => 'programada',
            ];
            $this->merge([
                'estado' => $map[$estado] ?? $estado
            ]);
        }
    }

    public function rules(): array
    {
        return [
            'nombre'                  => 'required|string|max:255',
            'tipo'                    => 'required|string|max:100',
            'descripcion'             => 'nullable|string',
            'cantidad_alumnos'        => 'sometimes|integer|min:1',
            'participantes_estimados' => 'sometimes|integer|min:1',
            'docente_id'              => 'sometimes|exists:usuarios,id',
            'responsable_id'          => 'sometimes|exists:usuarios,id',
            'estado'                  => 'sometimes|nullable|string|in:programada,planificada,en_curso,finalizada,cancelada,confirmada,pendiente,activa,completada,solicitada'
        ];
    }
}
