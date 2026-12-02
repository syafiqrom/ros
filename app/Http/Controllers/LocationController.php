<?php

namespace App\Http\Controllers;

use App\Models\Location;
use Inertia\Inertia;
use Inertia\Response;

class LocationController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('locations/index', [
            'locations' => Location::query()
                ->select(['id', 'name', 'addr1', 'addr2', 'city', 'region', 'zone', 'latitude', 'longitude', 'verified_by', 'verified_at', 'contact_name', 'phone', 'phone2'])
                ->orderBy('name')
                ->get(),
        ]);
    }
}
