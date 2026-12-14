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
        'vbeln',
        'volume',
        'start_time',
        'end_time',
        'drive_duration',
        'status',
        'failed_reason_id',
        'other_reason',
    ];

    public function logsheet(): BelongsTo
    {
        return $this->belongsTo(Logsheet::class);
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function failedReason(): BelongsTo
    {
        return $this->belongsTo(FailedReason::class);
    }

    /** @return HasMany<JobOrderAttachment, $this> */
    public function attachments(): HasMany
    {
        return $this->hasMany(JobOrderAttachment::class);
    }

    public function vehicle(): HasOneThrough
    {
        return $this->through('logsheet')->has('vehicle');
    }
}
