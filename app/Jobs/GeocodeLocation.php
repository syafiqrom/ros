<?php

namespace App\Jobs;

use App\Models\Location;
use App\Services\Geocoder;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class GeocodeLocation implements ShouldBeUnique, ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public int $backoff = 30;

    public function __construct(public int $locationId) {}

    public function uniqueId(): string
    {
        return (string) $this->locationId;
    }

    public function handle(Geocoder $geocoder): void
    {
        $location = Location::find($this->locationId);

        // Never touch a location that already has a pin (e.g. set by hand)
        if (! $location || $location->latitude !== null || $location->longitude !== null) {
            return;
        }

        $address = collect([$location->addr1, $location->addr2, $location->city])
            ->map(fn ($part) => trim((string) $part, " ,\t\r\n"))
            ->filter()
            ->implode(', ');

        $hit = $address !== '' ? $geocoder->lookup($address) : null;

        // Only write if the pin is still empty, in case someone saved one meanwhile.
        // Leaves verified_by / verified_at alone: a person must still check the pin.
        Location::whereKey($location->id)
            ->whereNull('latitude')
            ->whereNull('longitude')
            ->update([
                'latitude' => $hit['lat'] ?? null,
                'longitude' => $hit['lng'] ?? null,
                'geocoded_at' => now(),
            ]);
    }
}
