<?php

namespace App\Http\Controllers;

use App\Models\JobOrder;
use App\Models\Logsheet;
use App\Models\Order;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $now = now();
        $today = today();

        // Before 12pm: morning batch. From 12pm onwards: afternoon batch.
        $batch = $now->hour < 12 ? 'morning' : 'afternoon';

        $newOrders = Order::where('status', 'new');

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
}
