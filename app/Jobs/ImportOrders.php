<?php

namespace App\Jobs;

use App\Imports\Concerns\ParsesOrderRows;
use App\Imports\OrderFileReader;
use App\Models\Location;
use App\Models\Order;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;

class ImportOrders implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, ParsesOrderRows, Queueable;

    public int $timeout = 600;

    public int $tries = 1;

    public function __construct(
        private string $importId,
        private string $path,
        private int $total,
    ) {}

    public function handle(): void
    {
        $this->setMeta(['status' => 'processing', 'total' => $this->total]);
        Cache::put("import:{$this->importId}:processed", 0, 3600);

        $reader = new OrderFileReader(Storage::disk('local')->path($this->path));
        $seen = [];
        $batch = [];
        $processed = 0;

        foreach ($reader->rows() as $row) {
            $processed++;
            $data = $this->normalize($row);

            if ($this->invalidReason($data) === null) {
                $hash = $this->hashFor($data, $this->hashExtras($row));

                if (! isset($seen[$hash])) {
                    $seen[$hash] = true;

                    $order = new Order($data + [
                        'row_hash' => $hash,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                    $order->location_id = Location::findOrCreateForOrder($order, $this->importId)->id;

                    $batch[] = $order->getAttributes();
                }
            }

            if (count($batch) >= 500) {
                $this->flush($batch);
                $batch = [];
                Cache::put("import:{$this->importId}:processed", $processed, 3600);
            }
        }

        $this->flush($batch);
        Cache::put("import:{$this->importId}:processed", $processed, 3600);
        $this->setMeta(['status' => 'done']);
    }

    public function failed(\Throwable $e): void
    {
        $this->setMeta(['status' => 'failed']);
    }

    private function flush(array $batch): void
    {
        if ($batch) {
            Order::upsert($batch, ['row_hash'], ['updated_at', 'location_id']);
        }
    }

    private function setMeta(array $changes): void
    {
        $key = "import:{$this->importId}";
        Cache::put($key, array_merge(Cache::get($key, []), $changes), 3600);
    }
}
