<?php

namespace App\Http\Controllers;

use App\Jobs\GeocodeLocation;
use App\Models\Location;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class LocationController extends Controller
{
    public function index(Request $request): Response
    {
        $importId = $this->importIdFrom($request);

        $pending = Location::query()
            ->whereNull('latitude')
            ->whereNull('longitude')
            ->whereNull('geocoded_at')
            ->pluck('id');

        $pending->each(fn ($id) => GeocodeLocation::dispatch($id));

        return Inertia::render('locations/index', [
            'locations' => Location::query()
                ->select(['id', 'name', 'addr1', 'addr2', 'city', 'region', 'zone', 'latitude', 'longitude', 'verified_by', 'verified_at', 'contact_name', 'phone', 'phone2', 'import_id'])
                ->orderBy('name')
                ->get(),
            'importId' => $importId,
            'geocoding' => $pending->count(),
        ]);
    }

    public function edit(Request $request, Location $location): Response
    {
        return Inertia::render('locations/edit', [
            'location' => $location->load('contactUpdater:id,name'),
            'importId' => $this->importIdFrom($request),
        ]);
    }

    public function update(Request $request, Location $location): RedirectResponse
    {
        $location->fill($request->validate($this->rules()));

        if ($location->latitude !== null && $location->longitude !== null) {
            $location->verifiedBy()->associate($request->user());
            $location->verified_at = now();
        } else {
            $location->verifiedBy()->dissociate();
            $location->verified_at = null;
        }

        $location->save();

        $this->toast('success', 'Location saved.');

        $importId = $this->importIdFrom($request);

        return redirect(route('locations.index', $importId ? ['import' => $importId] : []));
    }

    private function importIdFrom(Request $request): ?string
    {
        $importId = $request->query('import');

        return is_string($importId) && Str::isUuid($importId) ? $importId : null;
    }

    /**
     * @return array<string, array<int, string>>
     */
    private function rules(): array
    {
        $phone = ['nullable', 'string', 'max:30', 'regex:/^[0-9+\-\s()]+$/'];

        return [
            'addr1' => ['required', 'string', 'max:255'],
            'addr2' => ['nullable', 'string', 'max:255'],
            'city' => ['required', 'string', 'max:255'],
            'region' => ['required', 'string', 'max:255'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90', 'required_with:longitude'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180', 'required_with:latitude'],
            'contact_name' => ['nullable', 'string', 'max:255'],
            'phone' => $phone,
            'phone2' => $phone,
            'delivery_note' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
