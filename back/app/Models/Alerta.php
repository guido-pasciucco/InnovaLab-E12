<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Alerta extends Model
{
    protected $table = 'alerta';

    protected $fillable = [
        'tipo',
        'referencia_tipo',
        'referencia_id',
        'fecha',
        'estado',
        'fecha_resolucion',
        'mensaje',
    ];

    protected $casts = [
        'fecha'            => 'datetime',
        'fecha_resolucion' => 'datetime',
    ];

    public function getEspacioIdAttribute()
    {
        return ($this->attributes['referencia_tipo'] ?? null) === 'espacio' 
            ? ($this->attributes['referencia_id'] ?? null) 
            : null;
    }

    public function getEquipamientoIdAttribute()
    {
        return ($this->attributes['referencia_tipo'] ?? null) === 'equipamiento' 
            ? ($this->attributes['referencia_id'] ?? null) 
            : null;
    }

    public function espacio(): BelongsTo
    {
        return $this->belongsTo(Espacio::class, 'referencia_id')->withDefault();
    }

    public function equipamiento(): BelongsTo
    {
        return $this->belongsTo(Equipamiento::class, 'referencia_id')->withDefault();
    }
}
