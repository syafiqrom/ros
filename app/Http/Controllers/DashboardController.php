<?php

namespace App\Http\Controllers;

use App\Models\Location;
use App\Models\Logsheet;
use App\Models\Order;
use App\Models\Setting;
use Carbon\CarbonPeriod;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $now = now();
        $today = today();

        return Inertia::render('dashboard', [
            'name' => $request->user()->name,
            'day' => $now->format('l'),
            'date' => $now->format('d F'),
            'today' => $this->todayStats($today),
            'truck_load' => $this->truckLoadToday($today),
            'deliveries_by_day' => $this->deliveriesByDay($today),
            'active_jobs' => $this->activeJobs($today),
        ]);
    }

    /**
     * Today's ongoing logsheets, with one status per drop for the strip.
     */
    private function activeJobs($today): array
    {
        $logsheets = Logsheet::with([
            'vehicle:id,plate_number',
            'jobOrders' => fn ($query) => $query
                ->select('id', 'logsheet_id', 'vbeln', 'status', 'start_time', 'end_time', 'ordinal')
                ->orderByRaw('ordinal IS NULL')
                ->orderBy('ordinal')
                ->orderBy('id'),
        ])
            ->select('id', 'code', 'zone', 'vehicle_id')
            ->whereDate('delivery_date', $today)
            ->where('status', 'ongoing')
            ->orderBy('code')
            ->get()
            ->map(function (Logsheet $logsheet) {
                // One box per DO in drop order. "current" = started but not finished yet.
                $drops = $logsheet->jobOrders
                    ->groupBy('vbeln')
                    ->map(function ($rows) {
                        $job = $rows->first();

                        return $job->status === 'pending' && $job->start_time && ! $job->end_time
                            ? 'current'
                            : $job->status;
                    })
                    ->values();

                return [
                    'id' => $logsheet->id,
                    'code' => $logsheet->code,
                    'plate_number' => $logsheet->vehicle?->plate_number,
                    'zone' => $logsheet->zone,
                    'drops' => $drops,
                    'done' => $drops->reject(fn ($status) => in_array($status, ['pending', 'current'], true))->count(),
                ];
            });

        return [
            'logsheets' => $logsheets->take(5)->values(),
            'running' => $logsheets->count(),
        ];
    }

    /**
     * Numbers for the dashboard cards and the "Today's drops" chart.
     * One DO on one logsheet counts as one job, the same as the Jobs page.
     */
    private function todayStats($today): array
    {
        $jobs = DB::table('job_orders')
            ->join('logsheets', 'logsheets.id', '=', 'job_orders.logsheet_id')
            ->whereDate('logsheets.delivery_date', $today);

        // One row per job first, then count. (COUNT(DISTINCT a, b) is MySQL-only, tests use SQLite.)
        $byStatus = DB::query()
            ->fromSub(
                (clone $jobs)
                    ->select('job_orders.status', 'job_orders.logsheet_id', 'job_orders.vbeln')
                    ->distinct(),
                'dos',
            )
            ->selectRaw('status, COUNT(*) AS total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $topReason = DB::query()
            ->fromSub(
                (clone $jobs)
                    ->where('job_orders.status', 'failed')
                    ->join('failed_reasons', 'failed_reasons.id', '=', 'job_orders.failed_reason_id')
                    ->selectRaw("CASE WHEN failed_reasons.is_other = 1 THEN 'Others' ELSE failed_reasons.label END AS label, "
                        .'job_orders.logsheet_id, job_orders.vbeln')
                    ->distinct(),
                'fails',
            )
            ->selectRaw('label, COUNT(*) AS total')
            ->groupBy('label')
            ->orderByDesc('total')
            ->first();

        return [
            'jobs' => [
                'delivered' => (int) ($byStatus['delivered'] ?? 0),
                'failed' => (int) ($byStatus['failed'] ?? 0),
                'cancelled' => (int) ($byStatus['cancelled'] ?? 0),
                'pending' => (int) ($byStatus['pending'] ?? 0),
            ],
            'top_failed_reason' => $topReason?->label,
            'need_logsheet' => Order::where('status', 'new')->distinct()->count('vbeln'),
            'pins_to_review' => Location::whereNull('verified_at')->count(),
        ];
    }

    /**
     * Today's load per truck, worked out like Reports › Truck utilisation:
     * average m³ per logsheet ÷ truck capacity. Drafts are left out.
     */
    private function truckLoadToday($today): array
    {
        $perLogsheet = DB::table('job_orders')
            ->join('logsheets', 'logsheets.id', '=', 'job_orders.logsheet_id')
            ->whereDate('logsheets.delivery_date', $today)
            ->where('logsheets.status', '!=', 'draft')
            ->selectRaw('logsheets.id, logsheets.vehicle_id, SUM(job_orders.volume) AS volume')
            ->groupBy('logsheets.id', 'logsheets.vehicle_id');

        $trucks = DB::query()
            ->fromSub($perLogsheet, 'sheets')
            ->join('vehicles', 'vehicles.id', '=', 'sheets.vehicle_id')
            ->where('vehicles.capacity_cubic_meter', '>', 0)
            ->selectRaw('vehicles.id, vehicles.plate_number, vehicles.capacity_cubic_meter AS capacity, '
                .'COUNT(*) AS logsheets, AVG(sheets.volume) AS avg_volume')
            ->groupBy('vehicles.id', 'vehicles.plate_number', 'vehicles.capacity_cubic_meter')
            ->get()
            ->map(fn ($row) => [
                'id' => $row->id,
                'plate_number' => $row->plate_number,
                'logsheets' => (int) $row->logsheets,
                'load' => round($row->avg_volume / $row->capacity * 100, 1),
            ])
            ->sortByDesc('load')
            ->values();

        $logsheets = $trucks->sum('logsheets');

        return [
            'trucks' => $trucks,
            // every logsheet counts equally, like the report's "Avg load used"
            'fleet_avg' => $logsheets > 0
                ? round($trucks->sum(fn ($truck) => $truck['load'] * $truck['logsheets']) / $logsheets, 1)
                : null,
        ];
    }

    /**
     * Delivered and failed jobs per day for the last 7 working days, today included.
     * Working days come from Settings › General, like Reports › Delivery performance.
     */
    private function deliveriesByDay($today): array
    {
        $workingDays = Setting::get('general')['working_days'];

        // 14 calendar days back always holds 7 working days (with 4+ working days a week)
        $days = collect(CarbonPeriod::create($today->copy()->subDays(13), $today))
            ->filter(fn ($day) => in_array($day->dayOfWeekIso, $workingDays, true))
            ->map(fn ($day) => $day->toDateString())
            ->slice(-7)
            ->values();

        if ($days->isEmpty()) {
            return [];
        }

        // One row per job first, then count (same idea as todayStats)
        $counts = DB::query()
            ->fromSub(
                DB::table('job_orders')
                    ->join('logsheets', 'logsheets.id', '=', 'job_orders.logsheet_id')
                    ->whereBetween('logsheets.delivery_date', [$days->first(), $days->last()])
                    ->whereIn('job_orders.status', ['delivered', 'failed'])
                    ->select('logsheets.delivery_date', 'job_orders.status', 'job_orders.logsheet_id', 'job_orders.vbeln')
                    ->distinct(),
                'dos',
            )
            ->selectRaw('delivery_date, status, COUNT(*) AS total')
            ->groupBy('delivery_date', 'status')
            ->get()
            // e.g. "2026-12-23|delivered" => 168
            ->mapWithKeys(fn ($row) => [$row->delivery_date.'|'.$row->status => (int) $row->total]);

        return $days
            ->map(fn (string $date) => [
                'date' => $date,
                'delivered' => $counts[$date.'|delivered'] ?? 0,
                'failed' => $counts[$date.'|failed'] ?? 0,
            ])
            ->all();
    }
}
