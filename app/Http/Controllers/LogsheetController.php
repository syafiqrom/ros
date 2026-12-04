<?php

namespace App\Http\Controllers;

use App\Models\Logsheet;
use App\Models\Vehicle;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class LogsheetController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('logsheets/index', [
            'logsheets' => Logsheet::with('vehicle:id,plate_number')
                ->latest('delivery_date')
                ->get(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('logsheets/create', [
            'vehicles' => Vehicle::orderBy('plate_number')->get(['id', 'plate_number']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate($this->rules());
        Logsheet::create($validated);

        return redirect()->route('logsheets.index')
            ->with('flash', ['banner' => 'Logsheet created successfully.']);
    }

    public function show(Logsheet $logsheet)
    {
        $logsheet->load(['vehicle', 'joborders.order']);
        $counts = $logsheet->joborders->countBy('status');

        return Inertia::render('logsheets/show', [
            'logsheet' => $logsheet,
            'pending_count' => $counts->get('pending', 0),
            'completed_count' => $counts->get('completed', 0),
            'failed_count' => $counts->get('failed', 0),
            'cancelled_count' => $counts->get('cancelled', 0),
        ]);
    }

    private function rules(?Logsheet $logsheet = null): array
    {
        return [
            'code' => 'required|string|max:255',
            'delivery_date' => 'required|date',
            'batch' => ['required', Rule::in(['morning', 'afternoon'])],
            'zone' => 'required|string|max:255',
            'load_time' => 'required|date_format:H:i',
            'depart_time' => 'required|date_format:H:i|after:load_time',
            'status' => ['required', Rule::in(['draft', 'ready', 'in_progress', 'completed'])],
            'notes' => 'nullable|string|max:255',
            'vehicle_id' => 'nullable|exists:vehicles,id',
        ];
    }
}
