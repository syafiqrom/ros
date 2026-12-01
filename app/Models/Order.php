<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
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
        'volum',
        'status',
        'row_hash',
    ];

    public function jobOrder(): HasOne
    {
        return $this->hasOne(JobOrder::class);
    }
}
