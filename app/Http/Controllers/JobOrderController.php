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
        $data = $request->validate([
            'order_ids' => ['required', 'array', 'min:1'],
            'order_ids.*' => ['integer', 'distinct', 'exists:orders,id'],
        ]);

        DB::transaction(function () use ($data, $logsheet) {
            $orders = Order::whereIn('id', $data['order_ids'])
                ->where('tzone', $logsheet->zone) // keep orders inside the logsheet's zone
                ->whereDoesntHave('jobOrder')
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
        });

        return back()->with('success', 'Orders added to logsheet.');
    }
}
