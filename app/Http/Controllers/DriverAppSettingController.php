<?php

namespace App\Http\Controllers;

use App\Models\FailedReason;
use App\Models\Setting;
use App\Models\Vehicle;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class DriverAppSettingController extends Controller
{
    public function edit(): Response
    {
        $setting = Setting::with('updater:id,name')->where('section', 'driver_app')->first();

        return Inertia::render('system/driver-app/edit', [
            'reasons' => FailedReason::ordered()->where('is_other', false)->get(['id', 'label', 'is_active']),
            'otherLabel' => FailedReason::where('is_other', true)->value('label'),
            'passwordSet' => filled($setting?->value['password_hash'] ?? null),
            'passwordChangedAt' => $setting?->updated_at?->toISOString(),
            'passwordChangedBy' => $setting?->updater?->name,
            'truckCount' => Vehicle::count(),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'reasons' => ['present', 'array'],
            'reasons.*.id' => ['nullable', 'integer', Rule::exists('failed_reasons', 'id')->where('is_other', false)],
            'reasons.*.label' => ['required', 'string', 'max:100', 'distinct:ignore_case'],
            'reasons.*.is_active' => ['required', 'boolean'],
        ], [
            'reasons.*.label.required' => 'Type a reason or remove the row.',
            'reasons.*.label.distinct' => 'This reason is listed twice.',
        ]);

        $rows = collect($validated['reasons']);

        // Reasons missing from the list were removed on the page
        $removed = FailedReason::where('is_other', false)
            ->whereNotIn('id', $rows->pluck('id')->filter())
            ->withCount('jobOrders')
            ->get();

        $used = $removed->firstWhere('job_orders_count', '>', 0);

        if ($used) {
            throw ValidationException::withMessages([
                'reasons' => "\"{$used->label}\" is used by {$used->job_orders_count} job(s). Turn off \"Show to drivers\" instead of deleting it.",
            ]);
        }

        DB::transaction(function () use ($rows, $removed) {
            FailedReason::whereIn('id', $removed->pluck('id'))->delete();

            foreach ($rows as $row) {
                FailedReason::updateOrCreate(
                    ['id' => $row['id'] ?? null],
                    ['label' => $row['label'], 'is_active' => $row['is_active']],
                );
            }
        });

        $this->toast('success', 'Failed reasons saved.');

        return back();
    }

    public function updatePassword(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'password' => ['required', 'confirmed', Password::defaults()],
        ]);

        Setting::set('driver_app', [
            ...Setting::get('driver_app'),
            'password_hash' => Hash::make($validated['password']),
        ], $request->user()->id);

        $this->toast('success', 'Driver password changed.');

        return back();
    }
}
