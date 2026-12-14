<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Order extends Model
{
    protected $fillable = [
        'vbeln',
        'pdate',
        'name',
        'addr1',
        'addr2',
        'city',
        'region',
        'tzone',
        'location_id',
        'volum',
        'status',
        'row_hash',
    ];

    /** @return HasOne<JobOrder, $this> */
    public function jobOrder(): HasOne
    {
        return $this->hasOne(JobOrder::class);
    }

    public function location(): BelongsTo
    {
        return $this->belongsTo(Location::class);
    }
}
