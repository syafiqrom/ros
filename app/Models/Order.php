<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Order extends Model
{
    protected $fillable = [
        'vbeln',
        'wadat',
        'pdate',
        'ptime',
        'soldto',
        'sname',
        'name',
        'addr1',
        'addr2',
        'city',
        'pernr',
        'region',
        'tzone',
        'lgort',
        'werks',
        'vstel',
        'vkbur',
        'spart',
        'posnr',
        'matnr',
        'desc',
        'lfimg',
        'volum',
        'row_hash',
        'status',
        'location_id',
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
