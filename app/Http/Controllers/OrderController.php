<?php

namespace App\Http\Controllers;

use App\Imports\OrderImport;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Maatwebsite\Excel\Facades\Excel;

class OrderController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(): Response
    {
        return Inertia::render('orders/index', [
            'orders' => Order::latest()->get(),
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'file' => [
                'required', 'file', 'mimes:xlsx,xls,csv,txt', 'max:10240',
                function ($attribute, $value, $fail) {
                    if (! str_starts_with($value->getClientOriginalName(), 'DO')) {
                        $fail('The file name must start with DO.');
                    }
                },
            ],
        ]);

        $id = (string) Str::uuid();
        Cache::put("import:$id", ['status' => 'queued', 'total' => null], 3600);
        Cache::put("import:$id:processed", 0, 3600);

        Excel::queueImport(new OrderImport($id), $validated['file']);

        return redirect()
            ->route('orders.index')
            ->with('success', 'Import started.')
            ->with('import_id', $id);
    }

    public function importStatus(string $id): JsonResponse
    {
        $meta = Cache::get("import:$id");

        if (! $meta) {
            return response()->json(['status' => 'unknown', 'total' => null, 'processed' => 0]);
        }

        $processed = (int) Cache::get("import:$id:processed", 0);
        if ($meta['total'] !== null) {
            $processed = min($processed, $meta['total']);
        }

        return response()->json($meta + ['processed' => $processed]);
    }

    public function map(): Response
    {
        return Inertia::render('orders/map-view');
    }
}
