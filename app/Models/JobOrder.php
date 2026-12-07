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
        'unload_duration',
        'status',
        'reason',
    ];

    public function logsheet(): BelongsTo
    {
        return $this->belongsTo(Logsheet::class);
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function attachments(): HasMany
    {
        return $this->hasMany(JobOrderAttachment::class);
    }

    public function vehicle(): HasOneThrough
    {
        return $this->through('logsheet')->has('vehicle');
    }
}
