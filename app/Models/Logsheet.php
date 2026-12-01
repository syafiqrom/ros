<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Logsheet extends Model
{
    protected $fillable = [
        'code',
        'delivery_date',
        'batch',
        'zone',
        'load_time',
        'depart_time',
        'status',
        'completed_at',
        'notes',
        'vehicle_id',
    ];

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class);
    }
}
