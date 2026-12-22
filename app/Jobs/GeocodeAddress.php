<?php

namespace App\Jobs;

use App\Models\Geocode;
use App\Services\Geocoder;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class GeocodeAddress implements ShouldBeUnique, ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public int $backoff = 30;

    public int $uniqueFor = 600;

    public function __construct(public string $address) {}

    public function uniqueId(): string
    {
        return Geocode::hashFor($this->address);
    }

    public function handle(Geocoder $geocoder): void
    {
        $hash = $this->uniqueId();

        if (Geocode::where('address_hash', $hash)->exists()) {
            return;
        }

        $hit = $geocoder->lookup($this->address);

        Geocode::updateOrCreate(
            ['address_hash' => $hash],
            ['address' => $this->address] + ($hit ?? []),
        );
    }
}
