<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LocationAlias extends Model
{
    protected $fillable = [
        'address_hash',
    ];

    public function location(): BelongsTo
    {
        return $this->belongsTo(Location::class);
    }
}
