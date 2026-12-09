<?php

namespace App\Http\Controllers;

use App\Models\JobOrder;
use App\Models\Logsheet;
use App\Models\Order;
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
        $logsheets = Logsheet::query()
            ->with('vehicle:id,plate_number,capacity_cubic_meter')
            ->withCount([
                'jobOrders',
                'jobOrders as jobs_done_count' => fn ($q) => $q->where('status', '!=', 'pending'),
            ])
            ->withSum('jobOrders as total_volume', 'volume')
            ->latest('delivery_date')
            ->get();

        // Stats use ALL of today's logsheets, including completed ones
        $todays = Logsheet::query()
            ->whereDate('delivery_date', today())
            ->withCount([
                'jobOrders',
                'jobOrders as jobs_done_count' => fn ($q) => $q->where('status', '!=', 'pending'),
            ])
            ->get();

        return Inertia::render('logsheets/index', [
            'logsheets' => $logsheets,
            'stats' => [
                'ongoing' => $todays->where('status', 'ongoing')->count(),
                'today_total' => $todays->count(),
                'drops_done' => (int) $todays->sum('jobs_done_count'),
                'drops_total' => (int) $todays->sum('job_orders_count'),
                'unassigned_count' => Order::where('status', 'unassigned')->count(),
                'unassigned_volume' => (float) Order::where('status', 'unassigned')->sum('volum'),
                'trucks_with_sheet' => $todays->pluck('vehicle_id')->filter()->unique()->count(),
                'trucks_total' => Vehicle::count(),
            ],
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
            'delivered_count' => $counts->get('delivered', 0),
            'failed_count' => $counts->get('failed', 0),
            'cancelled_count' => $counts->get('cancelled', 0),
        ]);
    }

    public function assign(Logsheet $logsheet)
    {
        $logsheet->load('vehicle');

        $jobs_in_logsheet = JobOrder::with('order')
            ->where('logsheet_id', $logsheet->id)
            ->get();

        $orders_in_zone = Order::where('tzone', $logsheet->zone)
            ->where('status', 'unassigned')
            ->get();

        return Inertia::render('logsheets/assign', [
            'logsheet' => $logsheet,
            'jobs_in_logsheet' => $jobs_in_logsheet,
            'orders_in_zone' => $orders_in_zone,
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
            'status' => ['required', Rule::in(['draft', 'ready', 'ongoing', 'completed'])],
            'notes' => 'nullable|string|max:255',
            'vehicle_id' => 'nullable|exists:vehicles,id',
        ];
    }

    public function example(): Response
    {
        return Inertia::render('logsheets/example');
    }
}
