<?php

namespace App\Http\Controllers;

use App\Models\JobOrder;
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
        return Inertia::render('joborders/index', [
            'joborders' => JobOrder::with([
                'order:id,vbeln,name,addr1,addr2,city',
                'logsheet:id,code,delivery_date,zone,vehicle_id,batch',
                'logsheet.vehicle:id,plate_number',
            ])
                ->latest('created_at')
                ->get(),
        ]);
    }

    public function show(Request $request, JobOrder $joborder): Response
    {
        return Inertia::render('joborders/show', [
            'joborder' => $joborder->load([
                'order:id,vbeln,name,addr1,addr2,city,tzone',
                'logsheet:id,code,delivery_date,batch,zone,vehicle_id',
                'logsheet.vehicle:id,plate_number',
                'attachments.uploader:id,name',
                'attachments.uploaderVehicle:id,plate_number',
                'failedReason:id,label,is_other',
            ]),
            'canManageDeliveries' => $request->user()->can('manage-deliveries'),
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

        $added = DB::transaction(function () use ($data, $logsheet) {
            $orders = Order::whereIn('id', $data['order_ids'])
                ->where('tzone', $logsheet->zone)
                ->where('status', 'unassigned') // use your real initial status
                ->lockForUpdate()
                ->get();

            foreach ($orders as $order) {
                JobOrder::create([
                    'logsheet_id' => $logsheet->id,
                    'order_id' => $order->id,
                    'vbeln' => $order->vbeln,
                    'volume' => $order->volum,
                    'status' => 'pending',
                ]);
                $order->update(['status' => 'assigned']);
            }

            return $orders->count();
        });

        $skipped = count($data['order_ids']) - $added;

        return back()->with(
            $added > 0 ? 'success' : 'error',
            $added > 0
                ? "{$added} order(s) added.".($skipped ? " {$skipped} skipped (wrong zone or already assigned)." : '')
                : 'No orders were added (wrong zone or already assigned).',
        );
    }
}
