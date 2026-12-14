<?php

namespace App\Imports;

use App\Imports\Concerns\ParsesOrderRows;
use App\Models\Location;
use App\Models\Order;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Support\Facades\Cache;
use Maatwebsite\Excel\Concerns\ToModel;
use Maatwebsite\Excel\Concerns\WithBatchInserts;
use Maatwebsite\Excel\Concerns\WithChunkReading;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\WithUpsertColumns;
use Maatwebsite\Excel\Concerns\WithUpserts;
use Maatwebsite\Excel\Events\AfterChunk;
use Maatwebsite\Excel\Events\AfterImport;
use Maatwebsite\Excel\Events\BeforeImport;
use Maatwebsite\Excel\Events\ImportFailed;

class OrderImport implements ShouldQueue, ToModel, WithBatchInserts, WithChunkReading, WithEvents, WithHeadingRow, WithUpsertColumns, WithUpserts
{
    use ParsesOrderRows;

    /** hashes already seen in this chunk (avoids "row affected twice" on upsert) */
    private array $seen = [];

    public function __construct(private string $importId) {}

    public function registerEvents(): array
    {
        return [
            BeforeImport::class => function (BeforeImport $event) {
                $rows = array_sum($event->getReader()->getTotalRows());
                $this->setMeta(['status' => 'processing', 'total' => max(0, $rows - 1)]);
                Cache::put("import:{$this->importId}:processed", 0, 3600);
            },
            AfterChunk::class => function () {
                Cache::increment("import:{$this->importId}:processed", $this->chunkSize());
            },
            AfterImport::class => function () {
                $this->setMeta(['status' => 'done']);
            },
            ImportFailed::class => function () {
                $this->setMeta(['status' => 'failed']);
            },
        ];
    }

    private function setMeta(array $changes): void
    {
        $key = "import:{$this->importId}";
        Cache::put($key, array_merge(Cache::get($key, []), $changes), 3600);
    }

    public function model(array $row): ?Order
    {
        $data = $this->normalize($row);

        if ($this->invalidReason($data) !== null) {
            return null;
        }
        // (the old "all null" check is covered by invalidReason)

        $hash = $this->hashFor($data);
        if (isset($this->seen[$hash])) {
            return null;
        }
        $this->seen[$hash] = true;

        $order = new Order($data + [
            'row_hash' => $hash,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        $order->location_id = Location::findOrCreateForOrder($order, $this->importId)->id;

        return $order;
    }

    public function uniqueBy(): string
    {
        return 'row_hash';
    }

    public function upsertColumns(): array
    {
        return ['updated_at', 'location_id'];
    }

    public function batchSize(): int
    {
        return 500;
    }

    public function chunkSize(): int
    {
        return 500;
    }
}
