<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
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

    public function edit(Location $location): Response
    {
        return Inertia::render('locations/edit', [
            'location' => $location->load('contactUpdater:id, name'),
        ]);
    }

    public function update(Request $request, Location $location): RedirectResponse
    {
        $location->fill($request->validate($this->rules()));
        
        if ($location->latitude !== null && $location->longitude !== null) {
            $location->verified_by = $request->user()->id;
            $location->verified_at = now();
        } else {
            $location->verified_by = null;
            $location->verified_at = null;
        }

        $location->save();

        $this->toast('success', 'Location saved.');
        
        return redirect()->route('locations.index');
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
            'zone' => ['required', 'string', 'max:255'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90', 'required_with:longitude'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180', 'required_with:latitude'],
            'contact_name' => ['required', 'string', 'max:255'],
            'phone' => $phone,
            'phone2' => $phone,
        ];
    }

}
