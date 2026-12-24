<?php

namespace App\Imports\Concerns;

use Carbon\Carbon;
use PhpOffice\PhpSpreadsheet\Shared\Date;

trait ParsesOrderRows
{
    /**
     * Every column here is stored. All except tzone are also part of the duplicate hash.
     *
     * @param  array<int|string, mixed>  $row
     * @return array<string, mixed>
     */
    protected function normalize(array $row): array
    {
        return [
            'vbeln' => $this->str($row['vbeln'] ?? null),
            'wadat' => $this->str($row['wadat'] ?? null),
            'pdate' => $this->date($row['pdate'] ?? null, 'Y-m-d'),
            'ptime' => $this->str($row['ptime'] ?? null),
            'soldto' => $this->str($row['soldto'] ?? null),
            'sname' => $this->str($row['sname'] ?? null),
            'name' => $this->str($row['name'] ?? null),
            'addr1' => $this->str($row['addr1'] ?? null),
            'addr2' => $this->str($row['addr2'] ?? null),
            'city' => $this->str($row['city'] ?? null),
            'pernr' => $this->str($row['pernr'] ?? null),
            'region' => $this->str($row['region'] ?? null),
            'tzone' => $this->str($row['tzone'] ?? null),
            'lgort' => $this->str($row['lgort'] ?? null),
            'werks' => $this->str($row['werks'] ?? null),
            'vstel' => $this->str($row['vstel'] ?? null),
            'vkbur' => $this->str($row['vkbur'] ?? null),
            'spart' => $this->str($row['spart'] ?? null),
            'posnr' => $this->str($row['posnr'] ?? null),
            'matnr' => $this->str($row['matnr'] ?? null),
            'desc' => $this->str($row['desc'] ?? null),
            'lfimg' => $this->str($row['lfimg'] ?? null),
            'volum' => $this->num($row['volum'] ?? null),
        ];
    }

    protected function hashFor(array $data): string
    {
        // unset tzone because it is not part of the duplicate hash
        // imported excel may have changes/mistake on the zone code
        unset($data['tzone']);

        return sha1(json_encode($data));
    }

    /** [type, reason] or null if the row is fine */
    protected function invalidCheck(array $data): ?array
    {
        if ($data['tzone'] === null) {
            return ['empty', 'tzone is empty'];
        }
        if (! str_starts_with($data['tzone'], 'L')) {
            return ['zone', "Zone {$data['tzone']} is not an L zone"];
        }
        foreach (['vbeln', 'pdate', 'name', 'volum'] as $field) {
            if ($data[$field] === null) {
                return ['empty', "$field is empty"];
            }
        }

        return null;
    }

    protected function invalidReason(array $data): ?string
    {
        return $this->invalidCheck($data)[1] ?? null;
    }

    protected function num(mixed $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }
        if (! is_numeric($value)) {
            return $this->str($value);
        }

        return number_format((float) $value, 3, '.', '');
    }

    protected function str(mixed $value): ?string
    {
        if ($value === null) {
            return null;
        }
        if (is_float($value) && floor($value) == $value) {
            $value = (int) $value;
        }
        $value = trim((string) $value);

        // turns the 0x13 and 0x19 bytes into spaces before they reach the database or the hash.
        $value = trim(preg_replace('/[\x00-\x08\x0B-\x1F]+/', ' ', (string) $value));

        return $value === '' ? null : $value;
    }

    protected function date(mixed $value, string $format): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }
        if (is_float($value) && floor($value) == $value) {
            $value = (int) $value;
        }
        $string = trim((string) $value);

        if (preg_match('/^\d{8}$/', $string)) {
            try {
                return Carbon::createFromFormat('Ymd', $string)->format($format);
            } catch (\Throwable) {
                return null;
            }
        }
        if (is_numeric($value) && $value > 0 && $value < 100000) {
            return Date::excelToDateTimeObject($value)->format($format);
        }

        return null;
    }
}
