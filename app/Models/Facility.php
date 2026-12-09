<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Facility extends Model
{
    protected $fillable = [
        'name',
        'type',
        'address',
        'city',
        'postcode',
        'state',
        'latitude',
        'longitude',
        'radius_m',
    ];

    protected function casts(): array
    {
        return [
            'latitude' => 'float',
            'longitude' => 'float',
            'radius_m' => 'integer',
            'is_default' => 'boolean',
        ];
    }
}
