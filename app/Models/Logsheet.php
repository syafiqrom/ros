<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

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

    /**
     * Ongoing logsheets on this date, one entry per drop (DO) in route order.
     * Used by the Active jobs page (and the dashboard card).
     */
    public static function activeOn(string $date): Collection
    {
        return static::query()
            ->with([
                'vehicle:id,plate_number',
                'jobOrders' => fn ($query) => $query
                    ->select('id', 'logsheet_id', 'order_id', 'vbeln', 'status', 'start_time', 'end_time', 'ordinal', 'failed_reason_id', 'other_reason')
                    ->with(['order:id,name', 'failedReason:id,label,is_other'])
                    ->orderByRaw('ordinal IS NULL')
                    ->orderBy('ordinal')
                    ->orderBy('id'),
            ])
            ->select('id', 'code', 'batch', 'zone', 'vehicle_id')
            ->whereDate('delivery_date', $date)
            ->where('status', 'ongoing')
            ->orderBy('code')
            ->get()
            ->map(function (Logsheet $logsheet) {
                // one box per DO; "current" = driver started it but hasn't finished
                $drops = $logsheet->jobOrders
                    ->groupBy('vbeln')
                    ->map(function ($rows) {
                        $job = $rows->first();
                        $isCurrent = $job->status === 'pending' && $job->start_time && ! $job->end_time;

                        return [
                            'status' => $isCurrent ? 'current' : $job->status,
                            'customer' => $job->order->name,
                            'reason' => $job->failedReason?->is_other ? $job->other_reason : $job->failedReason?->label,
                            'time' => $job->end_time ? substr((string) $job->end_time, 0, 5) : null,
                        ];
                    })
                    ->values();

                $current = $drops->search(fn ($drop) => $drop['status'] === 'current');

                return [
                    'id' => $logsheet->id,
                    'code' => $logsheet->code,
                    'batch' => $logsheet->batch,
                    'plate_number' => $logsheet->vehicle?->plate_number,
                    'zone' => $logsheet->zone,
                    'drops' => $drops,
                    'done' => $drops->whereNotIn('status', ['pending', 'current'])->count(),
                    'failed' => $drops->where('status', 'failed')->count(),
                    'now_at' => $current === false ? null : [
                        'drop' => $current + 1,
                        'customer' => $drops[$current]['customer'],
                    ],
                ];
            });
    }

    protected function casts(): array
    {
        return [
            'delivery_date' => 'date',
        ];
    }
}
