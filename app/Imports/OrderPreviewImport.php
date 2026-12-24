<?php

namespace App\Imports;

use App\Imports\Concerns\ParsesOrderRows;
use App\Models\Location;
use App\Models\LocationAlias;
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

    /** Addresses in this file with no Location yet, counted once each (same lookup as the import). */
    public function newAddressCount(): int
    {
        $hashes = collect($this->new)
            ->map(fn ($r) => Location::hashAddress($r['data']['name'], $r['data']['addr1'], $r['data']['addr2'], $r['data']['city']))
            ->unique()
            ->values();

        $known = $hashes->chunk(1000)
            ->flatMap(fn ($chunk) => LocationAlias::whereIn('address_hash', $chunk->all())->pluck('address_hash'))
            ->all();

        return $hashes->diff($known)->count();
    }

    public function displayRows(): array
    {
        return array_map(fn ($r) => [
            'row' => $r['row'],
            'vbeln' => $r['vbeln'],
            'sname' => $r['data']['sname'],
            'name' => $r['name'],
            'tzone' => $r['data']['tzone'],
            'addr1' => $r['data']['addr1'],
            'addr2' => $r['data']['addr2'],
            'desc' => $r['data']['desc'],
            'volum' => $r['data']['volum'],
            'pdate' => $r['data']['pdate'],
        ], $this->new);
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

            $hash = $this->hashFor($data);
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
