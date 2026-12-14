<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class FailedReason extends Model
{
    protected $fillable = ['label', 'is_active', 'is_other'];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'is_other' => 'boolean',
        ];
    }

    // A–Z, with "Others" always last
    /** @param Builder<FailedReason> $query */
    public function scopeOrdered(Builder $query): void
    {
        $query->orderBy('is_other')->orderBy('label');
    }

    /** @return HasMany<JobOrder, $this> */
    public function jobOrders(): HasMany
    {
        return $this->hasMany(JobOrder::class);
    }
}
