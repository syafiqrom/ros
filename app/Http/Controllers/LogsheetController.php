<?php

namespace App\Http\Controllers;

use App\Models\JobOrder;
use App\Models\Location;
use App\Models\Logsheet;
use App\Models\Order;
use App\Models\Vehicle;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class LogsheetController extends Controller
{
    // Fallback when there are no vehicles coordinate to show (Kuala Lumpur)
    private const DEFAULT_CENTER = ['lat' => 3.139, 'lng' => 101.6869];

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
        $today_logsheet = Logsheet::query()
            ->whereDate('delivery_date', today())
            ->withCount([
                'jobOrders',
                'jobOrders as jobs_done_count' => fn ($q) => $q->where('status', '!=', 'pending'),
            ])
            ->get();

        return Inertia::render('logsheets/index', [
            'logsheets' => $logsheets,
            'stats' => [
                'ongoing_logsheet_count' => $today_logsheet->where('status', 'ongoing')->count(),
                'today_logsheet_count' => $today_logsheet->count(),
                'drops_done' => (int) $today_logsheet->sum('jobs_done_count'),
                'drops_total' => (int) $today_logsheet->sum('job_orders_count'),
                'unassigned_count' => Order::where('status', 'new')->count(),
                'unassigned_volume' => (float) Order::where('status', 'new')->sum('volum'),
                'trucks_with_sheet' => $today_logsheet->pluck('vehicle_id')->filter()->unique()->count(),
                'trucks_total' => Vehicle::count(),
            ],
        ]);
    }

    public function create(Request $request): Response
    {
        $now = now();
        $date = today();

        // Before 12pm: today afternoon. After 12pm: tomorrow morning.
        if ($now->hour < 12) {
            $defaultBatch = 'afternoon';
        } else {
            $defaultBatch = 'morning';
            $date = $date->addDay();
        }
        $defaultDate = $date->toDateString();

        // Use query values if valid, otherwise fall back to defaults
        $batch = in_array($request->query('batch'), ['morning', 'afternoon'], true)
            ? $request->query('batch')
            : $defaultBatch;

        $deliveryDate = preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) $request->query('delivery_date'))
            ? $request->query('delivery_date')
            : $defaultDate;

        return Inertia::render('logsheets/create', [
            'vehicles' => Vehicle::orderBy('plate_number')->get(['id', 'plate_number']),
            'default_batch' => $defaultBatch,
            'default_date' => $defaultDate,
            'taken' => $this->takenFor($batch, $deliveryDate),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate($this->rules());
        DB::transaction(function () use ($validated) {
            Logsheet::create($validated + ['code' => $this->nextCode()]);
        });

        return redirect()->route('logsheets.index')
            ->with('flash', ['banner' => 'Logsheet created successfully.']);
    }

    private function nextCode(): string
    {
        $prefix = 'DT';
        $start = 10500;

        // Longest code first, so DT100000 sorts above DT99999
        $last = Logsheet::where('code', 'like', $prefix.'%')
            ->lockForUpdate()
            ->orderByRaw('LENGTH(code) DESC')
            ->orderBy('code', 'desc')
            ->value('code');

        $number = $last ? ((int) substr($last, strlen($prefix))) + 1 : $start;

        return $prefix.$number;
    }

    public function edit(Request $request, Logsheet $logsheet): Response
    {
        $currentDate = $logsheet->delivery_date->format('Y-m-d');

        // Use query values if valid, otherwise the logsheet's own values
        $batch = in_array($request->query('batch'), ['morning', 'afternoon'], true)
            ? $request->query('batch')
            : $logsheet->batch;

        $deliveryDate = preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) $request->query('delivery_date'))
            ? $request->query('delivery_date')
            : $currentDate;

        return Inertia::render('logsheets/edit', [
            'logsheet' => [
                'id' => $logsheet->id,
                'code' => $logsheet->code,
                'delivery_date' => $currentDate,
                'batch' => $logsheet->batch,
                'zone' => $logsheet->zone,
                'load_time' => $logsheet->load_time ? substr($logsheet->load_time, 0, 5) : '',
                'depart_time' => $logsheet->depart_time ? substr($logsheet->depart_time, 0, 5) : '',
                'status' => $logsheet->status,
                'notes' => $logsheet->notes ?? '',
                'vehicle_id' => (string) $logsheet->vehicle_id,
            ],
            'vehicles' => Vehicle::orderBy('plate_number')->get(['id', 'plate_number']),
            // Exclude this logsheet so its own zone/truck aren't flagged as used
            'taken' => $this->takenFor($batch, $deliveryDate, $logsheet->id),
        ]);
    }

    public function update(Request $request, Logsheet $logsheet): RedirectResponse
    {
        $validated = $request->validate($this->rules($logsheet));

        $logsheet->update($validated);

        return redirect()->route('logsheets.assign', $logsheet)
            ->with('flash', ['banner' => 'Logsheet updated successfully.']);
    }

    public function show(Logsheet $logsheet): Response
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
        $logsheet->load('vehicle')
            ->loadSum('jobOrders as total_volume', 'volume');

        $jobs_in_logsheet = JobOrder::with('order')
            ->where('logsheet_id', $logsheet->id)
            ->orderByRaw('ordinal IS NULL') // new jobs go to the bottom
            ->orderBy('ordinal')
            ->orderBy('id')
            ->get()
            ->groupBy('vbeln')
            ->map(function ($rows) {
                $job = $rows->first();
                $job->volume = $rows->sum('volume');

                return $job;
            })
            ->values();

        // group duplicate vbeln and sum volume
        $orders_in_zone = Order::where('tzone', $logsheet->zone)
            ->where('status', 'new')
            ->get()
            ->groupBy('vbeln')
            ->map(function ($rows) {
                $order = $rows->first();
                $order->volum = $rows->sum('volum');

                return $order;
            })
            ->values();

        $locations = $this->jobLocations($jobs_in_logsheet);

        return Inertia::render('logsheets/assign', [
            'logsheet' => $logsheet,
            'jobs_in_logsheet' => $jobs_in_logsheet,
            'orders_in_zone' => $orders_in_zone,
            'job_locations' => $locations,
            'map_center' => $this->mapCenter($locations),
        ]);
    }

    public function optimize(Request $request, Logsheet $logsheet): RedirectResponse
    {
        abort_unless($request->user()->can('manage-deliveries'), 403);

        // Don't pull an ongoing/completed sheet back to ready, or ready an empty one
        if (! in_array($logsheet->status, ['draft', 'ready'], true) || ! $logsheet->jobOrders()->exists()) {
            return back()->with('flash', ['banner' => 'This logsheet cannot be optimized.']);
        }

        // TODO: Route optimzation
        DB::transaction(function () use ($logsheet) {
            // One drop per DO, sorted by addr1 then addr2
            $drops = $logsheet->jobOrders()
                ->with('order:id,addr1,addr2')
                ->orderBy('id')
                ->get()
                ->groupBy('vbeln')
                ->sort(fn ($a, $b) => strnatcasecmp($a->first()->order?->addr1 ?? '', $b->first()->order?->addr1 ?? '')
                    ?: strnatcasecmp($a->first()->order?->addr2 ?? '', $b->first()->order?->addr2 ?? ''))
                ->values();

            foreach ($drops as $index => $rows) {
                JobOrder::whereKey($rows->pluck('id'))->update(['ordinal' => $index + 1]);
            }

            $logsheet->update(['status' => 'ready']);
        });

        return back()->with('flash', ['banner' => 'Logsheet is now ready.']);
    }

    /** @return array<string, mixed> */
    private function rules(?Logsheet $logsheet = null): array
    {
        return [
            'delivery_date' => 'required|date',
            'batch' => ['required', Rule::in(['morning', 'afternoon'])],
            'zone' => 'required|string|max:255',
            'load_time' => 'nullable|date_format:H:i',
            'depart_time' => 'nullable|date_format:H:i|after:load_time',
            'status' => ['required', Rule::in(['draft', 'ready', 'ongoing', 'completed'])],
            'notes' => 'nullable|string|max:255',
            'vehicle_id' => 'required|exists:vehicles,id',
        ];
    }

    public function example(): Response
    {
        return Inertia::render('logsheets/example');
    }

    /**
     * Zones and vehicles already used by logsheets in the given batch/date.
     *
     * @return array{zones: Collection, vehicle_ids: Collection}
     */
    private function takenFor(string $batch, string $deliveryDate, ?int $exceptId = null): array
    {
        $existing = Logsheet::query()
            ->where('batch', $batch)
            ->whereDate('delivery_date', $deliveryDate)
            ->when($exceptId, fn ($q) => $q->where('id', '!=', $exceptId))
            ->get(['zone', 'vehicle_id']);

        return [
            'zones' => $existing->pluck('zone')->filter()->unique()->values(),
            'vehicle_ids' => $existing->pluck('vehicle_id')->filter()->unique()
                ->map(fn ($id) => (string) $id)->values(),
        ];
    }

    private function jobLocations(Collection $jobs): Collection
    {
        $ids = $jobs->pluck('location_id')->filter()->unique();

        return Location::whereIn('id', $ids)
            ->whereNotNull('latitude')
            ->whereNotNull('longitude')
            ->get(['id', 'latitude', 'longitude'])
            ->map(fn ($l) => ['id' => $l->id, 'lat' => $l->latitude, 'lng' => $l->longitude])
            ->values();
    }

    private function mapCenter(Collection $points): array
    {
        if ($points->isEmpty()) {
            return self::DEFAULT_CENTER;
        }

        // Midpoint of the bounding box. Unlike a plain average, a cluster of
        // vehicles in one spot won't drag the map away from an outlier.
        return [
            'lat' => ($points->min('lat') + $points->max('lat')) / 2,
            'lng' => ($points->min('lng') + $points->max('lng')) / 2,
        ];
    }
}
