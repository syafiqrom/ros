<?php

namespace App\Http\Controllers;

use App\Exports\DeliveryPerformanceExport;
use App\Exports\FailedDeliveriesExport;
use App\Exports\TruckUtilisationExport;
use App\Models\Logsheet;
use App\Models\Setting;
use App\Models\Vehicle;
use Carbon\CarbonImmutable;
use Carbon\CarbonPeriod;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Maatwebsite\Excel\Facades\Excel;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class ReportController extends Controller
{
    private const MAX_DAYS = 31;

    private const FINISHED = ['delivered', 'failed', 'cancelled'];

    private const COUNTS = "SUM(CASE WHEN job_orders.status = 'delivered' THEN 1 ELSE 0 END) AS delivered, "
        ."SUM(CASE WHEN job_orders.status = 'failed' THEN 1 ELSE 0 END) AS failed, "
        ."SUM(CASE WHEN job_orders.status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled";

    public function deliveryPerformance(Request $request): Response
    {
        $filters = $this->filters($request);

        return Inertia::render('reports/delivery-performance', [
            ...$this->filterProps($filters),
            ...$this->deliveryPerformanceData($filters),
        ]);
    }

    public function deliveryPerformanceExport(Request $request): BinaryFileResponse
    {
        $filters = $this->filters($request);

        return Excel::download(
            new DeliveryPerformanceExport(
                $this->exportFilters('Delivery performance', $filters),
                $this->deliveryPerformanceData($filters),
            ),
            $this->exportFileName('delivery-performance', $filters),
        );
    }

    /**
     * Delivery performance numbers, shared by the page and the Excel export.
     *
     * @param  array{from: CarbonImmutable, to: CarbonImmutable, vehicle: int|string|null, zone: string|null}  $filters
     * @return array<string, mixed>
     */
    private function deliveryPerformanceData(array $filters): array
    {
        $base = $this->filteredDrops($filters)
            ->whereIn('job_orders.status', self::FINISHED);

        // totals for the KPI cards
        $totals = (clone $base)
            ->selectRaw(self::COUNTS.', COUNT(DISTINCT job_orders.logsheet_id) AS logsheets')
            ->first();

        // per day for the chart (only working days, empty days still shown)
        $byDate = (clone $base)
            ->selectRaw('logsheets.delivery_date AS date, '.self::COUNTS)
            ->groupBy('logsheets.delivery_date')
            ->get()
            ->keyBy('date');

        $workingDays = Setting::get('general')['working_days'];

        $perDay = collect(CarbonPeriod::create($filters['from'], $filters['to']))
            ->filter(fn ($day) => in_array($day->dayOfWeekIso, $workingDays, true))
            ->map(fn ($day) => [
                'date' => $day->toDateString(),
                ...$this->counts($byDate->get($day->toDateString())),
            ])
            ->values();

        // per truck for the table
        $perTruck = (clone $base)
            ->join('vehicles', 'vehicles.id', '=', 'logsheets.vehicle_id')
            ->selectRaw('vehicles.id, vehicles.plate_number, '.self::COUNTS.', '
                .'COUNT(DISTINCT job_orders.logsheet_id) AS logsheets, '
                ."COUNT(DISTINCT CASE WHEN logsheets.batch = 'morning' THEN logsheets.id END) AS morning, "
                ."COUNT(DISTINCT CASE WHEN logsheets.batch = 'afternoon' THEN logsheets.id END) AS afternoon")
            ->groupBy('vehicles.id', 'vehicles.plate_number')
            ->orderBy('vehicles.plate_number')
            ->get()
            ->map(fn ($row) => [
                'id' => $row->id,
                'plate_number' => $row->plate_number,
                ...$this->counts($row),
                'logsheets' => (int) $row->logsheets,
                'morning' => (int) $row->morning,
                'afternoon' => (int) $row->afternoon,
            ]);

        return [
            'totals' => [
                ...$this->counts($totals),
                'logsheets' => (int) $totals->logsheets,
            ],
            'perDay' => $perDay,
            'perTruck' => $perTruck,
        ];
    }

    public function failedDeliveries(Request $request): Response
    {
        $filters = $this->filters($request);

        return Inertia::render('reports/failed-deliveries', [
            ...$this->filterProps($filters),
            ...$this->failedDeliveriesData($filters),
        ]);
    }

    public function failedDeliveriesExport(Request $request): BinaryFileResponse
    {
        $filters = $this->filters($request);

        return Excel::download(
            new FailedDeliveriesExport(
                $this->exportFilters('Failed deliveries', $filters),
                $this->failedDeliveriesData($filters),
            ),
            $this->exportFileName('failed-deliveries', $filters),
        );
    }

    /**
     * Failed Deliveries numbers, shared by the page and the Excel export.
     *
     * @param  array{from: CarbonImmutable, to: CarbonImmutable, vehicle: int|string|null, zone: string|null}  $filters
     * @return array<string, mixed>
     */
    private function failedDeliveriesData(array $filters): array
    {
        // delivered + failed, for failure rate
        $completed = $this->filteredDrops($filters)
            ->whereIn('job_orders.status', ['delivered', 'failed'])
            ->count();

        $failed = $this->filteredDrops($filters)
            ->where('job_orders.status', 'failed');

        // failures by reason, biggest first
        $byReason = (clone $failed)
            ->leftJoin('failed_reasons', 'failed_reasons.id', '=', 'job_orders.failed_reason_id')
            ->selectRaw("CASE WHEN failed_reasons.is_other = 1 THEN 'Others' "
                ."ELSE COALESCE(failed_reasons.label, 'No reason') END AS label, COUNT(*) AS total")
            ->groupBy('failed_reasons.id', 'failed_reasons.label', 'failed_reasons.is_other')
            ->orderByDesc('total')
            ->get()
            ->map(fn ($row) => [
                'label' => $row->label,
                'count' => (int) $row->total,
            ]);

        // customers with 2 or more failed DOs in this period, most failures first
        $repeatCustomers = (clone $failed)
            ->join('orders', 'orders.id', '=', 'job_orders.order_id')
            ->selectRaw('orders.name AS customer, COUNT(DISTINCT job_orders.vbeln) AS failed_dos, MAX(logsheets.delivery_date) AS last_failed')
            ->groupBy('orders.name')
            ->havingRaw('COUNT(DISTINCT job_orders.vbeln) >= 2')
            ->orderByDesc('failed_dos')
            ->orderBy('orders.name')
            ->get()
            ->map(fn ($row) => [
                'customer' => $row->customer,
                'failed_dos' => (int) $row->failed_dos,
                'last_failed' => $row->last_failed,
            ]);

        // failed DOs list: failed only and max 31 days, so small enough to send in full
        $failedJobs = (clone $failed)
            ->join('orders', 'orders.id', '=', 'job_orders.order_id')
            ->join('vehicles', 'vehicles.id', '=', 'logsheets.vehicle_id')
            ->leftJoin('failed_reasons', 'failed_reasons.id', '=', 'job_orders.failed_reason_id')
            ->select([
                'job_orders.id',
                'job_orders.vbeln',
                'orders.name AS customer',
                'logsheets.delivery_date',
                'failed_reasons.label AS reason',
                'failed_reasons.is_other',
                'job_orders.other_reason',
                'vehicles.plate_number',
            ])
            ->orderByDesc('logsheets.delivery_date')
            ->orderByDesc('job_orders.id')
            ->get()
            ->map(fn ($row) => [
                'id' => $row->id,
                'vbeln' => $row->vbeln,
                'customer' => $row->customer,
                'date' => $row->delivery_date,
                'reason' => $row->is_other
                    ? 'Others: '.($row->other_reason ?: '—')
                    : ($row->reason ?? 'No reason'),
                'truck' => $row->plate_number,
            ]);

        return [
            'totals' => [
                'failed' => $byReason->sum('count'),
                'completed' => $completed,
            ],
            'byReason' => $byReason,
            'repeatCustomers' => $repeatCustomers,
            'failedJobs' => $failedJobs,
        ];
    }

    public function truckUtilisation(Request $request): Response
    {
        $filters = $this->filters($request);

        return Inertia::render('reports/truck-utilisation', [
            ...$this->filterProps($filters),
            ...$this->truckUtilisationData($filters),
        ]);
    }

    public function truckUtilisationExport(Request $request): BinaryFileResponse
    {
        $filters = $this->filters($request);

        return Excel::download(
            new TruckUtilisationExport(
                $this->exportFilters('Truck utilisation', $filters),
                $this->truckUtilisationData($filters),
            ),
            $this->exportFileName('truck-utilisation', $filters),
        );
    }

    /**
     * Truck Utilisation numbers, shared by the page and the Excel export.
     *
     * @param  array{from: CarbonImmutable, to: CarbonImmutable, vehicle: int|string|null, zone: string|null}  $filters
     * @return array<string, mixed>
     */
    private function truckUtilisationData(array $filters): array
    {
        $perLogsheet = $this->filteredDrops($filters)
            ->where('logsheets.status', '!=', 'draft')
            ->selectRaw('logsheets.id, logsheets.vehicle_id, logsheets.batch, logsheets.delivery_date, SUM(job_orders.volume) AS volume, '
                ."SUM(CASE WHEN job_orders.status IN ('delivered', 'failed') THEN 1 ELSE 0 END) AS drops")
            ->groupBy('logsheets.id', 'logsheets.vehicle_id', 'logsheets.batch', 'logsheets.delivery_date');

        $peakTrips = (clone $perLogsheet)
            ->get()
            ->groupBy('vehicle_id')
            ->map(fn ($trips) => $trips->sortByDesc('volume')->first());

        $perTruck = DB::query()
            ->fromSub($perLogsheet, 'sheets')
            ->join('vehicles', 'vehicles.id', '=', 'sheets.vehicle_id')
            ->selectRaw('vehicles.id, vehicles.plate_number, vehicles.capacity_cubic_meter AS capacity, '
                .'COUNT(*) AS logsheets, AVG(sheets.volume) AS avg_volume, MAX(sheets.volume) AS peak, '
                .'SUM(sheets.drops) AS drops, '
                ."SUM(CASE WHEN sheets.batch = 'morning' THEN 1 ELSE 0 END) AS morning, "
                ."SUM(CASE WHEN sheets.batch = 'afternoon' THEN 1 ELSE 0 END) AS afternoon, "
                .'SUM(CASE WHEN sheets.volume > vehicles.capacity_cubic_meter THEN 1 ELSE 0 END) AS over_capacity')
            ->groupBy('vehicles.id', 'vehicles.plate_number', 'vehicles.capacity_cubic_meter')
            ->get()
            ->map(fn ($row) => [
                'id' => $row->id,
                'plate_number' => $row->plate_number,
                'logsheets' => (int) $row->logsheets,
                'morning' => (int) $row->morning,
                'afternoon' => (int) $row->afternoon,
                'avg_volume' => round((float) $row->avg_volume, 1),
                'peak' => round((float) $row->peak, 1),
                'peak_date' => $peakTrips->get($row->id)?->delivery_date,
                'peak_batch' => $peakTrips->get($row->id)?->batch,
                'capacity' => round((float) $row->capacity, 2),
                'load' => $row->capacity > 0 ? round($row->avg_volume / $row->capacity * 100, 1) : null,
                'drops' => (int) $row->drops,
                'over_capacity' => (int) $row->over_capacity,
            ])
            ->sortByDesc('load')
            ->values();

        $logsheets = $perTruck->sum('logsheets');

        return [
            'totals' => [
                'logsheets' => $logsheets,
                'trucksUsed' => $perTruck->count(),
                'trucksTotal' => $filters['vehicle'] ? 1 : Vehicle::count(),
                // every logsheet counts equally, so weight each truck's load by its logsheets
                'load' => $logsheets > 0
                    ? round($perTruck->sum(fn ($truck) => ($truck['load'] ?? 0) * $truck['logsheets']) / $logsheets, 1)
                    : null,
                'drops' => $perTruck->sum('drops'),
                'overCapacity' => $perTruck->sum('over_capacity'),
            ],
            'perTruck' => $perTruck,
        ];
    }

    /**
     * Read the shared report filters from the URL.
     *
     * @return array{from: CarbonImmutable, to: CarbonImmutable, vehicle: int|string|null, zone: string|null}
     */
    private function filters(Request $request): array
    {
        $validated = $request->validate([
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:from'],
            'vehicle' => ['nullable', 'integer', 'exists:vehicles,id'],
            'zone' => ['nullable', 'string', 'max:10'],
        ]);

        $to = isset($validated['to']) ? CarbonImmutable::parse($validated['to']) : CarbonImmutable::today();
        $from = isset($validated['from']) ? CarbonImmutable::parse($validated['from']) : $to->subDays(6);

        // Keep reports to MAX_DAYS at most (also covers hand-typed URLs).
        if ($from->diffInDays($to) >= self::MAX_DAYS) {
            $from = $to->subDays(self::MAX_DAYS - 1);
        }

        return [
            'from' => $from,
            'to' => $to,
            'vehicle' => $validated['vehicle'] ?? null,
            'zone' => $validated['zone'] ?? null,
        ];
    }

    /**
     * Jobs joined to their logsheet, with the date, truck and zone filters applied.
     *
     * @param  array{from: CarbonImmutable, to: CarbonImmutable, vehicle: int|string|null, zone: string|null}  $filters
     */
    private function filteredJobs(array $filters): Builder
    {
        return DB::table('job_orders')
            ->join('logsheets', 'logsheets.id', '=', 'job_orders.logsheet_id')
            ->whereBetween('logsheets.delivery_date', [$filters['from']->toDateString(), $filters['to']->toDateString()])
            ->when($filters['vehicle'], fn ($query, $vehicleId) => $query->where('logsheets.vehicle_id', $vehicleId))
            ->when($filters['zone'], fn ($query, $zone) => $query->where('logsheets.zone', $zone));
    }

    /**
     * Like filteredJobs(), but one row per DO on a logsheet instead of one per line row,
     * so a DO with 33 lines counts as 1 drop. Volume is added up across its lines.
     * The subquery is named job_orders so the report queries can keep using job_orders.* columns.
     *
     * @param  array{from: CarbonImmutable, to: CarbonImmutable, vehicle: int|string|null, zone: string|null}  $filters
     */
    private function filteredDrops(array $filters): Builder
    {
        $drops = $this->filteredJobs($filters)
            ->selectRaw('MIN(job_orders.id) AS id, MIN(job_orders.order_id) AS order_id, '
                .'job_orders.logsheet_id, job_orders.vbeln, job_orders.status, '
                .'MAX(job_orders.failed_reason_id) AS failed_reason_id, MAX(job_orders.other_reason) AS other_reason, '
                .'SUM(job_orders.volume) AS volume')
            ->groupBy('job_orders.logsheet_id', 'job_orders.vbeln', 'job_orders.status');

        return DB::query()
            ->fromSub($drops, 'job_orders')
            ->join('logsheets', 'logsheets.id', '=', 'job_orders.logsheet_id');
    }

    /**
     * What every report page needs for the filter bar.
     *
     * @param  array{from: CarbonImmutable, to: CarbonImmutable, vehicle: int|string|null, zone: string|null}  $filters
     * @return array<string, mixed>
     */
    private function filterProps(array $filters): array
    {
        return [
            'filters' => [
                'from' => $filters['from']->toDateString(),
                'to' => $filters['to']->toDateString(),
                'vehicle' => $filters['vehicle'],
                'zone' => $filters['zone'],
            ],
            'vehicles' => Vehicle::query()->orderBy('plate_number')->get(['id', 'plate_number']),
            'zones' => Logsheet::query()->distinct()->orderBy('zone')->pluck('zone'),
            'maxDays' => self::MAX_DAYS,
        ];
    }

    /**
     * "Label, value" lines describing the filters, for the Summary sheet of an export.
     *
     * @param  array{from: CarbonImmutable, to: CarbonImmutable, vehicle: int|string|null, zone: string|null}  $filters
     * @return array<int, array{0: string, 1: string}>
     */
    private function exportFilters(string $report, array $filters): array
    {
        $truck = $filters['vehicle']
            ? (string) Vehicle::query()->whereKey($filters['vehicle'])->value('plate_number')
            : 'All trucks';

        return [
            ['Report', $report],
            ['From', $filters['from']->format('j M Y')],
            ['To', $filters['to']->format('j M Y')],
            ['Truck', $truck],
            ['Zone', $filters['zone'] ?? 'All zones'],
            ['Exported at', now()->format('j M Y, g:i A')],
        ];
    }

    /**
     * e.g. delivery-performance_2026-12-01_2026-12-17.xlsx
     *
     * @param  array{from: CarbonImmutable, to: CarbonImmutable, vehicle: int|string|null, zone: string|null}  $filters
     */
    private function exportFileName(string $report, array $filters): string
    {
        return sprintf('%s_%s_%s.xlsx', $report, $filters['from']->toDateString(), $filters['to']->toDateString());
    }

    /**
     * @return array{delivered: int, failed: int, cancelled: int}
     */
    private function counts(?object $row): array
    {
        return [
            'delivered' => (int) ($row->delivered ?? 0),
            'failed' => (int) ($row->failed ?? 0),
            'cancelled' => (int) ($row->cancelled ?? 0),
        ];
    }

    // Logsheet History
    public function logsheetHistory(Request $request): Response
    {
        $filters = $this->filters($request);

        $logsheets = Logsheet::query()
            ->where('status', 'completed')
            ->whereBetween('delivery_date', [
                $filters['from']->toDateString(),
                $filters['to']->toDateString(),
            ])
            ->when($filters['vehicle'], fn ($query, $vehicleId) => $query->where('vehicle_id', $vehicleId))
            ->when($filters['zone'], fn ($query, $zone) => $query->where('zone', $zone))
            ->with('vehicle:id,plate_number,capacity_cubic_meter')
            ->withCount([
                'jobOrders',
                'jobOrders as jobs_done_count' => fn ($q) => $q->where('status', '!=', 'pending'),
            ])
            ->withSum('jobOrders as total_volume', 'volume')
            ->latest('delivery_date')
            ->get();

        return Inertia::render('reports/logsheet-history', [
            ...$this->filterProps($filters),
            'logsheets' => $logsheets,
        ]);
    }
}
