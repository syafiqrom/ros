<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Geocode extends Model
{
    protected $guarded = [];

    public static function fullAddress(?string $addr1, ?string $addr2): string
    {
        $address = collect([$addr1, $addr2])
            ->map(fn ($part) => trim((string) $part, " ,\t\r\n"))
            ->filter()
            ->implode(', ');

        return preg_replace('/\s+/', ' ', $address);
    }

    public static function hashFor(string $address): string
    {
        return hash('sha256', mb_strtolower($address));
    }
}
