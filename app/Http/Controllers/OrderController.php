<?php

namespace App\Http\Controllers;

use App\Imports\OrderPreviewImport;
use App\Jobs\ImportOrders;
use App\Models\JobOrder;
use App\Models\Logsheet;
use App\Models\Order;
use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class OrderController extends Controller
{
    public function index(): Response
    {
        $date = today();

        $todayOrders = Order::where('pdate', $date);

        // one row per vbeln and status, with volum summed
        $orders = Order::latest()
            ->get()
            ->groupBy(fn ($order) => $order->vbeln.'|'.$order->status)
            ->map(function ($rows) {
                $order = $rows->first();
                $order->volum = $rows->sum('volum');

                return $order;
            })
            ->values();

        $last_imported_time = Order::latest()->value('created_at');
        $today_last_imported_time = Order::where('pdate', $date)->latest()->value('created_at');
        $last_imported_order_count = $last_imported_time
            ? Order::where('created_at', $last_imported_time)->distinct()->count('vbeln')
            : 0;

        $logsheetIds = Logsheet::where('delivery_date', $date)->pluck('id');

        return Inertia::render('orders/index', [
            'orders' => $orders,
            'today_order_count' => (clone $todayOrders)->distinct()->count('vbeln'),
            'today_unassigned_order_count' => (clone $todayOrders)->where('status', 'new')->distinct()->count('vbeln'),
            'today_assigned_order_count' => JobOrder::whereIn('logsheet_id', $logsheetIds)->distinct()->count('vbeln'),
            'today_logsheet_count' => $logsheetIds->count(),
            'today_total_volume' => number_format((clone $todayOrders)->sum('volum'), 2),
            'today_unassigned_volume' => number_format((clone $todayOrders)->where('status', 'new')->sum('volum'), 2),
            'last_imported_time' => $last_imported_time,
            'today_last_imported_time' => $today_last_imported_time,
            'last_imported_order_count' => $last_imported_order_count,
            'counts' => [
                'new' => $orders->where('status', 'new')->count(),
                'assigned' => $orders->where('status', 'assigned')->count(),
                'all' => $orders->count(),
            ],
        ]);
    }

    public function map(): Response
    {
        return Inertia::render('orders/map-view');
    }

    // Import flow: form -> preview -> store -> status

    public function import(Request $request): Response
    {
        $token = $request->query('token');
        $preview = is_string($token) ? Cache::get("import-preview:$token") : null;

        return Inertia::render('orders/import', [
            'preview' => $preview ? Arr::except($preview, ['path']) : null,
        ]);
    }

    public function preview(Request $request)
    {
        $request->validate(['file' => $this->fileRules()]);

        $file = $request->file('file');
        $token = (string) Str::uuid();
        $path = $file->storeAs('imports', $token.'.upload', 'local');
        $parser = new OrderPreviewImport;

        try {
            $parser->parse(Storage::disk('local')->path($path));
        } catch (\Throwable $e) {
            report($e);
            Storage::disk('local')->delete($path);

            return back()->withErrors(['file' => 'Could not read this file.']);
        }

        if ($missing = $parser->missingColumns()) {
            Storage::disk('local')->delete($path);

            return back()->withErrors(['file' => 'Missing columns: '.implode(', ', $missing)]);
        }

        $parser->resolveDuplicates();

        Cache::put("import-preview:$token", [
            'token' => $token,
            'path' => $path,
            'file' => [
                'name' => $file->getClientOriginalName(),
                'rows' => $parser->rows,
                'columns' => count($parser->headings),
                'size' => $file->getSize(),
            ],
            'counts' => $parser->counts(),
            'newAddresses' => $parser->newAddressCount(),
            'volume' => round($parser->volume(), 1),
            'deliveryDates' => $parser->deliveryDates(),
            'zones' => $parser->zones(),
            'newRows' => $parser->displayRows(),
            'skippedRows' => $parser->skipped,
        ], 3600);

        return redirect()->route('orders.import', ['token' => $token]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate(['token' => ['required', 'uuid']]);

        $preview = Cache::get("import-preview:{$data['token']}");
        abort_if(! $preview, 422, 'Preview expired. Please upload the file again.');

        $id = (string) Str::uuid();
        Cache::put("import:$id", ['status' => 'queued', 'total' => null], 3600);
        Cache::put("import:$id:processed", 0, 3600);

        ImportOrders::dispatch($id, $preview['path'], $preview['file']['rows']);

        return redirect()
            ->route('orders.import', ['token' => $data['token']])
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

    public function template(): StreamedResponse
    {
        return response()->streamDownload(function () {
            $out = fopen('php://output', 'w');
            fputcsv($out, OrderPreviewImport::REQUIRED, "\t", '"', '');
            fputcsv($out, ['8001245598', '20261126', 'Example Sdn Bhd', 'No 1, Jalan 1', 'Taman Example', 'Petaling Jaya', 'Selangor', 'L01', '1.500'], "\t", '"', '');
            fclose($out);
        }, 'DO_template.txt', ['Content-Type' => 'text/plain']);
    }

    public function skipped(string $token)
    {
        $preview = Cache::get("import-preview:$token");
        abort_if(! $preview, 404);

        return response()->streamDownload(function () use ($preview) {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['row', 'vbeln', 'name', 'type', 'reason']);
            foreach ($preview['skippedRows'] as $r) {
                fputcsv($out, [$r['row'], $r['vbeln'], $r['name'], $r['type'], $r['reason']]);
            }
            fclose($out);
        }, 'skipped_rows.csv', ['Content-Type' => 'text/csv']);
    }

    /** @return list<string|Closure> */
    private function fileRules(): array
    {
        return [
            'required', 'file', 'max:10240',
            function ($attribute, $value, $fail) {
                $ext = strtolower($value->getClientOriginalExtension());
                if (! in_array($ext, ['xlsx', 'xls', 'csv', 'txt'], true)) {
                    $fail('The file must be an xlsx, xls, csv or txt file.');
                }
                if (! str_starts_with($value->getClientOriginalName(), 'DO')) {
                    $fail('The file name must start with DO.');
                }
            },
        ];
    }
}
