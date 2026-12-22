<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOneThrough;

class JobOrder extends Model
{
    protected $table = 'job_orders';

    protected $fillable = [
        'order_id',
        'logsheet_id',
        'location_id',
        'vbeln',
        'volume',
        'start_time',
        'end_time',
        'drive_duration',
        'status',
        'failed_reason_id',
        'other_reason',
    ];

    /** @return BelongsTo<Logsheet, $this> */
    public function logsheet(): BelongsTo
    {
        return $this->belongsTo(Logsheet::class);
    }

    /** @return BelongsTo<Order, $this> */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    /** @return BelongsTo<FailedReason, $this> */
    public function failedReason(): BelongsTo
    {
        return $this->belongsTo(FailedReason::class);
    }

    /** @return HasMany<JobOrderAttachment, $this> */
    public function attachments(): HasMany
    {
        return $this->hasMany(JobOrderAttachment::class);
    }

    /** @return HasOneThrough<Vehicle, Logsheet, $this> */
    public function vehicle(): HasOneThrough
    {
        return $this->hasOneThrough(
            Vehicle::class,
            Logsheet::class,
            'id',          // logsheets.id (key on the through table)
            'id',          // vehicles.id (key on the related table)
            'logsheet_id', // job_orders.logsheet_id (local key)
            'vehicle_id',  // logsheets.vehicle_id (through table's local key)
        );
    }

    /** @return BelongsTo<Location, $this> */
    public function location(): BelongsTo
    {
        return $this->belongsTo(Location::class);
    }
}
