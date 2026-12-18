<?php

namespace App\Exports;

use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithColumnFormatting;
use Maatwebsite\Excel\Concerns\WithCustomValueBinder;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithStrictNullComparison;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\WithTitle;
use Maatwebsite\Excel\Events\AfterSheet;
use PhpOffice\PhpSpreadsheet\Cell\Cell;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Cell\DefaultValueBinder;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

/**
 * One sheet of a report export: a tab name, a bold heading row and plain rows.
 */
class ReportSheet extends DefaultValueBinder implements FromArray, ShouldAutoSize, WithColumnFormatting, WithCustomValueBinder, WithEvents, WithHeadings, WithStrictNullComparison, WithStyles, WithTitle
{
    /**
     * @param  list<string>  $headings
     * @param  array<int, array<int, mixed>>  $rows
     * @param  array<string, string>  $formats  column letter => Excel number format
     * @param  bool  $hasTotalRow  make the last row bold (a Total row)
     * @param  list<string>  $textColumns  column letters to keep as text (e.g. DO numbers)
     */
    public function __construct(
        private string $title,
        private array $headings,
        private array $rows,
        private array $formats = [],
        private bool $hasTotalRow = false,
        private array $textColumns = [],
    ) {}

    public function title(): string
    {
        return $this->title;
    }

    public function headings(): array
    {
        return $this->headings;
    }

    public function array(): array
    {
        return $this->rows;
    }

    public function columnFormats(): array
    {
        return $this->formats;
    }

    public function bindValue(Cell $cell, mixed $value): bool
    {
        if (in_array($cell->getColumn(), $this->textColumns, true)) {
            $cell->setValueExplicit((string) $value, DataType::TYPE_STRING);

            return true;
        }

        return parent::bindValue($cell, $value);
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function styles(Worksheet $sheet): array
    {
        $bold = ['font' => ['bold' => true]];

        // row 1 = headings, rows 2… = data, so the last row is count + 1
        return $this->hasTotalRow
            ? [1 => $bold, count($this->rows) + 1 => $bold]
            : [1 => $bold];
    }

    /**
     * Keep the heading row visible while scrolling.
     *
     * @return array<class-string, callable>
     */
    public function registerEvents(): array
    {
        return [
            AfterSheet::class => fn (AfterSheet $event) => $event->sheet->freezePane('A2'),
        ];
    }
}
