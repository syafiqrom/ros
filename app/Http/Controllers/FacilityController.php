<?php

namespace App\Http\Controllers;

use App\Models\Facility;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class FacilityController extends Controller
{
    public const TYPES = ['warehouse', 'distribution_centre', 'port', 'hub', 'other'];

    public function index(): Response
    {
        return Inertia::render('system/facilities/index', [
            'facilities' => Facility::query()
                ->orderByDesc('is_default')
                ->orderBy('name')
                ->get(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('system/facilities/form', [
            'facility' => null,
            'types' => self::TYPES,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $facility = new Facility($request->validate($this->rules()));

        // first facility becomes the default start point automatically
        $facility->is_default = ! Facility::where('is_default', true)->exists();
        $facility->save();

        $this->toast('success', 'Facility added.');

        return to_route('settings.facilities.index');
    }

    public function edit(Facility $facility): Response
    {
        return Inertia::render('system/facilities/form', [
            'facility' => $facility,
            'types' => self::TYPES,
        ]);
    }

    public function update(Request $request, Facility $facility): RedirectResponse
    {
        $facility->update($request->validate($this->rules()));

        $this->toast('success', 'Facility saved.');

        return to_route('settings.facilities.index');
    }

    public function makeDefault(Facility $facility): RedirectResponse
    {
        // only one default: switch the old one off and the new one on together
        DB::transaction(function () use ($facility) {
            Facility::where('is_default', true)->update(['is_default' => false]);

            $facility->is_default = true;
            $facility->save();
        });

        $this->toast('success', "{$facility->name} is now the default start point.");

        return back();
    }

    public function destroy(Facility $facility): RedirectResponse
    {
        if ($facility->is_default) {
            $this->toast('error', 'Set another facility as default before deleting this one.');

            return back();
        }

        $facility->delete();

        $this->toast('success', 'Facility deleted.');

        return back();
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    private function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'type' => ['required', Rule::in(self::TYPES)],
            'address' => ['required', 'string', 'max:255'],
            'city' => ['required', 'string', 'max:255'],
            'postcode' => ['nullable', 'string', 'max:10'],
            'state' => ['nullable', 'string', 'max:255'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'radius_m' => ['required', 'integer', 'min:50', 'max:5000'],
        ];
    }
}
