<?php

namespace App\Http\Controllers;

use App\Models\Setting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class GeneralSettingController extends Controller
{
    public function edit(): Response
    {
        return Inertia::render('system/general/edit', [
            'general' => Setting::get('general'),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'company_name' => ['required', 'string', 'max:100'],
            'working_days' => ['required', 'array', 'min:1'],
            'working_days.*' => ['integer', 'between:1,7', 'distinct'],
            'offline_after_min' => ['required', 'integer', 'between:1,120'],
        ], [
            'working_days.required' => 'Pick at least one working day.',
            'working_days.min' => 'Pick at least one working day.',
        ], [
            'company_name' => 'company name',
            'offline_after_min' => 'offline time',
        ]);

        $validated['offline_after_min'] = (int) $validated['offline_after_min'];
        sort($validated['working_days']);

        Setting::set('general', $validated, $request->user()->id);

        $this->toast('success', 'General settings saved.');

        return back();
    }
}
