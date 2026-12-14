<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class Location extends Model
{
    protected $fillable = [
        'name',
        'addr1',
        'addr2',
        'city',
        'region',
        'zone',
        'latitude',
        'longitude',
        'contact_name',
        'phone',
        'phone2',
        'delivery_note',
        'import_id',
    ];

    protected function casts(): array
    {
        return [
            'latitude' => 'float',
            'longitude' => 'float',
            'verified_at' => 'datetime',
            'contact_updated_at' => 'datetime',
        ];
    }

    /** @return HasMany<LocationAlias, $this> */
    public function aliases(): HasMany
    {
        return $this->hasMany(LocationAlias::class);
    }

    /** @return BelongsTo<User, $this> */
    public function contactUpdater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'contact_updated_by');
    }

    /** @return HasMany<Order, $this> */
    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    /** @return BelongsTo<User, $this> */
    public function verifiedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    /**
     * Location without a pin. Must match getPinStatus() in locations/columns.
     *
     * @param  Builder<Location>  $query
     */
    public function scopeNeedsReview(Builder $query): void
    {
        $query->where(fn (Builder $q) => $q->whereNull('latitude')->orWhereNull('longitude'));
    }

    /** @param  Builder<Location>  $query */
    public function scopeFromImport(Builder $query, string $importID): void
    {
        $query->where('import_id', $importID);
    }

    /**
     * Fingerprint used to recognise the same DO address on future imports.
     * Only ignores case, extra spaces and trailing commas/full stops.
     */
    public static function hashAddress(?string ...$parts): string
    {
        $normalized = collect($parts)
            ->map(fn (?string $part) => Str::of($part ?? '')->upper()->squish()->rtrim(' ,.')->value())
            ->implode('|');

        return sha1($normalized);
    }

    public static function findOrCreateForOrder(Order $order, ?string $importId = null): self
    {
        $hash = self::hashAddress($order->name, $order->addr1, $order->addr2, $order->city);

        $existing = self::whereRelation('aliases', 'address_hash', $hash)->first();

        if ($existing) {
            return $existing;
        }

        try {
            return DB::transaction(function () use ($order, $hash, $importId) {
                $location = self::create([
                    'name' => $order->name,
                    'addr1' => $order->addr1,
                    'addr2' => $order->addr2,
                    'city' => $order->city,
                    'region' => $order->region,
                    'zone' => $order->tzone,
                    'import_id' => $importId,
                ]);

                $location->aliases()->create(['address_hash' => $hash]);

                return $location;
            });
        } catch (UniqueConstraintViolationException) {
            return self::whereRelation('aliases', 'address_hash', $hash)->firstOrFail();
        }
    }
}
