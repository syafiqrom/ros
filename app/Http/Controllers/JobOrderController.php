<?php

namespace App\Http\Controllers;

use App\Models\JobOrder;
use App\Models\Location;
use App\Models\LocationAlias;
use App\Models\Logsheet;
use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class JobOrderController extends Controller
{
    public function index(): Response
    {
        $joborders = JobOrder::with([
            'order:id,vbeln,name,addr1,addr2,city',
            'logsheet:id,code,delivery_date,zone,vehicle_id,batch',
            'logsheet.vehicle:id,plate_number',
        ])
            ->latest('created_at')
            ->orderBy('id') // keeps the same "first row" on every load
            ->get()
            ->groupBy(fn ($job) => $job->logsheet_id.'|'.$job->vbeln.'|'.$job->status)
            ->map(function ($rows) {
                $job = $rows->first();
                $job->volume = $rows->sum('volume');

                return $job;
            })
            ->values();

        return Inertia::render('joborders/index', [
            'joborders' => $joborders,
        ]);
    }

    public function show(Request $request, JobOrder $joborder): Response
    {
        $joborder->volume = JobOrder::where('logsheet_id', $joborder->logsheet_id)
            ->where('vbeln', $joborder->vbeln)
            ->where('status', $joborder->status)
            ->sum('volume');

        return Inertia::render('joborders/show', [
            'joborder' => $joborder->load([
                'order:id,vbeln,name,addr1,addr2,city,tzone',
                'logsheet:id,code,delivery_date,batch,zone,vehicle_id',
                'logsheet.vehicle:id,plate_number',
                'attachments.uploader:id,name',
                'attachments.uploaderVehicle:id,plate_number',
                'failedReason:id,label,is_other',
            ]),
            'from' => $request->query('from') === 'jobs' ? 'jobs' : 'logsheet',
        ]);
    }

    public function store(Request $request, Logsheet $logsheet)
    {
        abort_unless($request->user()->can('manage-deliveries'), 403);

        $data = $request->validate([
            'order_ids' => ['required', 'array', 'min:1'],
            'order_ids.*' => ['integer', 'distinct', 'exists:orders,id'],
        ]);

        $vbelns = Order::whereIn('id', $data['order_ids'])
            ->pluck('vbeln')
            ->unique();

        $added = DB::transaction(function () use ($vbelns, $logsheet) {
            $orders = Order::whereIn('vbeln', $vbelns)
                ->where('tzone', $logsheet->zone)
                ->where('status', 'new')
                ->lockForUpdate()
                ->get();

            $hashes = $orders->mapWithKeys(fn ($o) => [
                $o->id => Location::hashAddress($o->name, $o->addr1, $o->addr2, $o->city),
            ]);

            $locationIds = LocationAlias::whereIn('address_hash', $hashes->values())
                ->pluck('location_id', 'address_hash');

            foreach ($orders as $order) {
                JobOrder::create([
                    'logsheet_id' => $logsheet->id,
                    'order_id' => $order->id,
                    'vbeln' => $order->vbeln,
                    'volume' => $order->volum ?? 0,
                    'location_id' => $locationIds[$hashes[$order->id]] ?? null,
                    'status' => 'pending',
                ]);

                $order->update(['status' => 'assigned']);
            }

            // New jobs make the optimized route outdated
            if ($orders->isNotEmpty()) {
                Logsheet::whereKey($logsheet->id)
                    ->where('status', 'ready')
                    ->update(['status' => 'draft']);
            }

            return $orders->unique('vbeln')->count();
        });

        $skipped = $vbelns->count() - $added;

        return back()->with(
            $added > 0 ? 'success' : 'error',
            $added > 0
                ? "{$added} order(s) added.".($skipped ? " {$skipped} skipped (wrong zone or already assigned)." : '')
                : 'No orders were added (wrong zone or already assigned).',
        );
    }
}
