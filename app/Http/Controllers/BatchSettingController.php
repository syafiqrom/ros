<?php

namespace App\Http\Controllers;

use App\Models\Setting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class BatchSettingController extends Controller
{
    public function edit(): Response
    {
        $setting = Setting::with('updater:id,name')->where('section', 'batches')->first();

        return Inertia::render('system/batches/edit', [
            'batches' => Setting::get('batches'),
            'updatedBy' => $setting?->updater?->name,
            'updatedAt' => $setting?->updated_at?->toISOString(),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $time = ['required', 'date_format:H:i'];

        $validated = $request->validate([
            'morning.name' => ['required', 'string', 'max:30'],
            'morning.letter' => ['required', 'alpha', 'uppercase', 'size:1', 'different:afternoon.letter'],
            'morning.load_time' => $time,
            'morning.depart_time' => [...$time, 'after:morning.load_time'],
            'morning.latest_return' => [...$time, 'after:morning.depart_time'],
            'afternoon.name' => ['required', 'string', 'max:30'],
            'afternoon.letter' => ['required', 'alpha', 'uppercase', 'size:1', 'different:morning.letter'],
            'afternoon.load_time' => $time,
            'afternoon.depart_time' => [...$time, 'after:afternoon.load_time'],
            'afternoon.latest_return' => [...$time, 'after:afternoon.depart_time'],
        ], [
            'morning.letter.different' => 'Morning and afternoon must use different ID letters.',
            'afternoon.letter.different' => 'Morning and afternoon must use different ID letters.',
        ], [
            'morning.name' => 'morning batch name',
            'morning.letter' => 'morning ID letter',
            'morning.load_time' => 'morning load time',
            'morning.depart_time' => 'morning depart time',
            'morning.latest_return' => 'morning latest return',
            'afternoon.name' => 'afternoon batch name',
            'afternoon.letter' => 'afternoon ID letter',
            'afternoon.load_time' => 'afternoon load time',
            'afternoon.depart_time' => 'afternoon depart time',
            'afternoon.latest_return' => 'afternoon latest return',
        ]);

        Setting::set('batches', $validated, $request->user()->id);

        $this->toast('success', 'Batch times saved.');

        return back();
    }
}
