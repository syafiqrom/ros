<?php

namespace App\Http\Controllers;

use App\Models\JobOrder;
use App\Models\Logsheet;
use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    // Fallback when there are no vehicles coordinate to show (Kuala Lumpur)
    private const DEFAULT_CENTER = ['lat' => 3.139, 'lng' => 101.6869];

    public function index(Request $request): Response
    {
        $now = now();
        $today = today();

        // Before 12pm: morning batch. From 12pm onwards: afternoon batch.
        $batch = $now->hour < 12 ? 'morning' : 'afternoon';

        $newOrders = Order::where('status', 'new');
        $locations = $this->vehicleLocations();

        return Inertia::render('dashboard', [
            'name' => $request->user()->name,
            'day' => $now->format('l'),
            'date' => $now->format('d F'),

            'jobs_today_count' => JobOrder::whereHas(
                'logsheet',
                fn ($q) => $q->whereDate('delivery_date', $today)
            )->count(),
            'new_orders_count' => (clone $newOrders)->count(),
            'cancelled_job_count' => JobOrder::where('status', 'cancelled')->count(),
            'need_logsheet_count' => (clone $newOrders)->distinct()->count('tzone'),
            'ongoing_logsheets' => $this->ongoingLogsheets($today, $batch),
            'vehicle_locations' => $locations,
            'map_center' => $this->mapCenter($locations),
        ]);
    }

    private function ongoingLogsheets($date, string $batch)
    {
        return Logsheet::with('vehicle:id,plate_number')
            ->select('id', 'code', 'delivery_date', 'batch', 'zone', 'vehicle_id', 'status')
            ->withCount([
                'jobOrders as job_count',
                'jobOrders as job_completed' => fn ($q) => $q->where('status', 'completed'),
            ])
            ->whereDate('delivery_date', $date)
            ->where('batch', $batch)
            ->get()
            ->map(fn (Logsheet $l) => [
                'id' => $l->id,
                'code' => $l->code,
                'delivery_date' => $l->delivery_date->format('d M Y'),
                'batch' => $l->batch,
                'zone' => $l->zone,
                'plate_number' => $l->vehicle?->plate_number,
                'job_completed' => $l->job_completed,
                'job_count' => $l->job_count,
                'status' => $l->status,
            ]);
    }

    public function vehicleLocations()
    {
        // TODO: replace with real data, e.g. latest GPS ping per vehicle
        return collect([
            ['id' => 1,  'lat' => 3.20325,   'lng' => 101.63809],
            ['id' => 2,  'lat' => 3.427945,  'lng' => 101.55825],
            ['id' => 3,  'lat' => 3.0966381, 'lng' => 101.3914884],
            ['id' => 4,  'lat' => 3.0249624, 'lng' => 101.4796400],
            ['id' => 5,  'lat' => 3.0650191, 'lng' => 101.4796140],
            ['id' => 6,  'lat' => 3.0240840, 'lng' => 101.6111970],
            ['id' => 7,  'lat' => 2.9856603, 'lng' => 101.5470875],
            ['id' => 8,  'lat' => 3.0512123, 'lng' => 101.6205254],
            ['id' => 9,  'lat' => 2.9374998, 'lng' => 101.8216629],
            ['id' => 10, 'lat' => 3.0110989, 'lng' => 101.7423350],
            ['id' => 11, 'lat' => 3.1500313, 'lng' => 101.4750852],
            ['id' => 12, 'lat' => 3.0073770, 'lng' => 101.6157257],
            ['id' => 13, 'lat' => 3.072392,  'lng' => 101.410973],
        ]);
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
