<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class EspacioRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        // Extraer el ID del espacio del parámetro de la ruta ({espacio} o {id})
        $espacio = $this->route('espacio') ?? $this->route('id') ?? $this->espacio ?? $this->id;
        $espacioId = is_object($espacio) ? $espacio->id : $espacio;

        // Construir la regla unique compatible con PostgreSQL sin pasar cadenas vacías
        $nombreRule = Rule::unique('espacios', 'nombre');
        if (!empty($espacioId) && is_numeric($espacioId)) {
            $nombreRule->ignore((int) $espacioId);
        }

        return [
            'nombre'    => ['required', 'string', 'max:255', $nombreRule],
            'tipo'      => 'required|string|max:100',
            'capacidad' => 'required|integer|min:1',
            'ubicacion' => 'required|string|max:255',
            'estado'    => 'sometimes|in:disponible,operativo,mantenimiento,fuera_de_servicio',
        ];
    }

    public function messages(): array
    {
        return [
            'nombre.required'    => 'El nombre del espacio es obligatorio.',
            'nombre.unique'      => 'Ya existe un espacio registrado con ese nombre.',
            'tipo.required'      => 'El tipo de espacio es obligatorio.',
            'capacidad.required' => 'La capacidad debe ser un número entero mayor a 0.',
            'ubicacion.required' => 'La ubicación del espacio es obligatoria.',
            'estado.in'          => 'El estado especificado no es válido.',
        ];
    }
}
