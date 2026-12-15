<?php

namespace App\Imports;

use App\Imports\Concerns\ParsesOrderRows;
use App\Models\Location;
use App\Models\Order;
use Carbon\Carbon;

class OrderPreviewImport
{
    use ParsesOrderRows;

    public const REQUIRED = ['vbeln', 'pdate', 'name', 'addr1', 'addr2', 'city', 'region', 'tzone', 'volum'];

    public array $headings = [];

    public int $rows = 0;

    public array $new = [];

    public array $skipped = [];

    private array $seen = [];

    public function missingColumns(): array
    {
        return array_values(array_diff(self::REQUIRED, $this->headings));
    }

    /** Move rows that already exist in the DB from $new to $skipped. */
    public function resolveDuplicates(): void
    {
        $existing = [];
        foreach (array_chunk(array_column($this->new, 'hash'), 1000) as $chunk) {
            $existing += Order::whereIn('row_hash', $chunk)->pluck('created_at', 'row_hash')->all();
        }

        $this->new = array_values(array_filter($this->new, function ($r) use ($existing) {
            if (! isset($existing[$r['hash']])) {
                return true;
            }

            $this->skipped[] = [
                'row' => $r['row'], 'vbeln' => $r['vbeln'], 'name' => $r['name'],
                'type' => 'duplicate',
                'reason' => 'Already imported on '.Carbon::parse($existing[$r['hash']])->format('j M'),
            ];

            return false;
        }));

        usort($this->skipped, fn ($a, $b) => $a['row'] <=> $b['row']);
    }

    public function counts(): array
    {
        $by = array_count_values(array_column($this->skipped, 'type'));

        return [
            'new' => count($this->new),
            'duplicates' => $by['duplicate'] ?? 0,
            'notLZone' => $by['zone'] ?? 0,
            'empty' => $by['empty'] ?? 0,
        ];
    }

    public function volume(): float
    {
        return array_sum(array_map(fn ($r) => (float) $r['data']['volum'], $this->new));
    }

    public function zones(): array
    {
        $zones = array_count_values(array_map(fn ($r) => $r['data']['tzone'], $this->new));
        ksort($zones);

        return $zones;
    }

    public function deliveryDates(): array
    {
        $dates = array_unique(array_map(fn ($r) => $r['data']['pdate'], $this->new));
        sort($dates);

        return array_map(fn ($d) => Carbon::parse($d)->format('j M Y'), $dates);
    }

    /** Orders whose address has no Location yet. */
    public function newAddressCount(): int
    {
        $cache = [];

        return count(array_filter($this->new, function ($r) use (&$cache) {
            $d = $r['data'];
            $key = md5(json_encode([$d['name'], $d['addr1'], $d['addr2'], $d['city'], $d['region']]));

            // ASSUMPTION: mirror whatever lookup Location::findOrCreateForOrder() uses
            return $cache[$key] ??= ! Location::where([
                'name' => $d['name'], 'addr1' => $d['addr1'], 'addr2' => $d['addr2'],
                'city' => $d['city'], 'region' => $d['region'],
            ])->exists();
        }));
    }

    public function displayRows(int $limit = 500): array
    {
        return array_map(fn ($r) => [
            'row' => $r['row'], 'vbeln' => $r['vbeln'], 'name' => $r['name'],
            'city' => $r['data']['city'], 'tzone' => $r['data']['tzone'],
            'volum' => $r['data']['volum'], 'pdate' => $r['data']['pdate'],
        ], array_slice($this->new, 0, $limit));
    }

    public function parse(string $absolutePath): void
    {
        $reader = new OrderFileReader($absolutePath);

        foreach ($reader->rows() as $rowNo => $row) {
            $data = $this->normalize($row);

            if (! array_filter($data, fn ($v) => $v !== null)) {
                continue;
            }

            $this->rows++;
            $base = ['row' => $rowNo, 'vbeln' => $data['vbeln'], 'name' => $data['name']];

            if ($check = $this->invalidCheck($data)) {
                [$type, $reason] = $check;
                $this->skipped[] = $base + ['type' => $type, 'reason' => $reason];

                continue;
            }

            $hash = $this->hashFor($data, $this->hashExtras($row));
            if (isset($this->seen[$hash])) {
                $this->skipped[] = $base + ['type' => 'duplicate', 'reason' => 'Repeated earlier in this file'];

                continue;
            }
            $this->seen[$hash] = true;

            $this->new[] = $base + ['hash' => $hash, 'data' => $data];
        }

        $this->headings = $reader->headers;
    }
}
