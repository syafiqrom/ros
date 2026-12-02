<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Location extends Model
{
    protected $fillable = [
        'name',
        'addr1',
        'addr2',
        'city',
        'region',
        'zone',
        'latitude',
        'longitude',
        'contact_name',
        'phone',
        'phone2',
        'delivery_note',
    ];

    protected function casts(): array
    {
        return [
            'latitude' => 'float',
            'longitude' => 'float',
            'verified_at' => 'datetime',
            'contact_updated_at' => 'datetime',
        ];
    }

    public function verifier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    public function contactUpdater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'contact_updated_by');
    }
}
