<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property Carbon $delivery_date
 * @property-read int $job_count
 * @property-read int $job_completed
 */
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

    /** @return BelongsTo<Vehicle, $this> */
    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class);
    }

    /** @return HasMany<JobOrder, $this> */
    public function jobOrders(): HasMany
    {
        return $this->hasMany(JobOrder::class);
    }

    protected function casts(): array
    {
        return [
            'delivery_date' => 'date',
        ];
    }
}
