<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Sleep;

class Geocoder
{
    /** @return array{lat: float, lng: float, approximate: bool}|null */
    public function lookup(string $address): ?array
    {
        // Free plan allows 5 requests per second
        Sleep::for(250)->milliseconds();

        $result = Http::timeout(10)
            ->get('https://api.geoapify.com/v1/geocode/search', [
                'text' => $address,
                'filter' => 'countrycode:my',
                'format' => 'json',
                'limit' => 1,
                'apiKey' => config('services.geoapify.key'),
            ])
            ->throw() // errors retry instead of being saved as "not found"
            ->json('results.0');

        $type = $result['result_type'] ?? null;

        // A state or country centre is no use as a delivery pin
        if (! $result || in_array($type, ['state', 'country', 'unknown'], true)) {
            return null;
        }

        return [
            'lat' => (float) $result['lat'],
            'lng' => (float) $result['lon'],
            // Anything less precise than a building is only a rough pin
            'approximate' => ! in_array($type, ['building', 'amenity'], true),
        ];
    }
}
