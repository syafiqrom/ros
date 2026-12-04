<?php

namespace App\Http\Controllers;

use App\Models\JobOrder;
use Inertia\Inertia;
use Inertia\Response;

class JobOrderController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('joborders/index', [
            'joborders' => JobOrder::with([
                'order:id,vbeln,name,addr2',
                'logsheet:id,code,delivery_date,zone,vehicle_id,batch',
                'logsheet.vehicle:id,plate_number',
            ])
                ->latest('created_at')
                ->get(),
        ]);
    }

    public function store(StoreJobOrderRequest $request): RedirectResponse
    {
        // $joborder = JobOrder::create($request->validated());

        // return redirect()->route('joborders.index')
        //     ->with('success', 'JobOrder created successfully');
    }
}
