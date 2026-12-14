<?php

namespace App\Imports;

use PhpOffice\PhpSpreadsheet\IOFactory;

class OrderFileReader
{
    /** lowercase header names, filled once iteration starts */
    /** @var array<int, string> */
    public array $headers = [];

    public function __construct(private string $path) {}

    /** Real Excel files start with "PK" (xlsx) or D0CF11E0 (xls). Everything else is treated as text. */
    public function isSpreadsheet(): bool
    {
        $head = (string) file_get_contents($this->path, false, null, 0, 4);

        return str_starts_with($head, 'PK') || str_starts_with($head, "\xD0\xCF\x11\xE0");
    }

    /**
     * @return \Generator<int, array<string, mixed>> key = record number (header = 1, first data row = 2)
     */
    public function rows(): \Generator
    {
        return $this->isSpreadsheet() ? $this->spreadsheetRows() : $this->textRows();
    }

    private function textRows(): \Generator
    {
        $h = fopen($this->path, 'rb');
        $record = 0;

        while (($cells = fgetcsv($h, 0, "\t", '"', '')) !== false) {
            if ($cells === [null]) {
                continue; // blank line
            }
            $record++;
            $cells = array_map(fn ($c) => $this->utf8($c), $cells);

            if ($record === 1) {
                $this->setHeaders($cells);

                continue;
            }
            if ($row = $this->combine($cells)) {
                yield $record => $row;
            }
        }
        fclose($h);
    }

    private function spreadsheetRows(): \Generator
    {
        $sheet = IOFactory::load($this->path)->getActiveSheet();
        $record = 0;

        foreach ($sheet->toArray(null, false, false, false) as $cells) {
            $record++;
            if ($record === 1) {
                $this->setHeaders($cells);

                continue;
            }
            if ($row = $this->combine($cells)) {
                yield $record => $row;
            }
        }
    }

    private function setHeaders(array $cells): void
    {
        $headers = array_map(
            fn ($c) => strtolower(trim(ltrim((string) $c, "\xEF\xBB\xBF"))),
            $cells
        );
        while ($headers && end($headers) === '') {
            array_pop($headers); // SAP pads rows with empty trailing columns
        }
        $this->headers = $headers;
    }

    private function combine(array $cells): ?array
    {
        $n = count($this->headers);
        $cells = array_slice(array_pad($cells, $n, null), 0, $n);

        if (! array_filter($cells, fn ($v) => $v !== null && trim((string) $v) !== '')) {
            return null; // fully empty row
        }

        return array_combine($this->headers, $cells);
    }

    /** SAP exports here are Windows-1252; keep UTF-8 as is. */
    private function utf8(?string $value): ?string
    {
        if ($value === null || mb_check_encoding($value, 'UTF-8')) {
            return $value;
        }

        return mb_convert_encoding($value, 'UTF-8', 'Windows-1252');
    }
}
