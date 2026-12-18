<?php

namespace App\Exports;

use Carbon\CarbonImmutable;
use Maatwebsite\Excel\Concerns\Export;
use Maatwebsite\Excel\Concerns\WithMultipleSheets;
use PhpOffice\PhpSpreadsheet\Shared\Date;
use PhpOffice\PhpSpreadsheet\Style\NumberFormat;

class TruckUtilisationExport implements Export, WithMultipleSheets
{
    /**
     * @param  array<int, array{0: string, 1: string}>  $filters  "Label, value" lines for the Summary sheet
     * @param  array<string, mixed>  $data  from ReportController::truckUtilisationData()
     */
    public function __construct(
        private array $filters,
        private array $data,
    ) {}

    public function sheets(): array
    {
        $totals = $this->data['totals'];
        $perTruck = collect($this->data['perTruck']);

        $summary = [
            ...$this->filters,
            ['', ''],
            ['Avg load used', $totals['load'] === null ? '-' : $totals['load'].'%'],
            ['Logsheets', $totals['logsheets']],
            ['Avg logsheets per truck', $totals['trucksUsed'] > 0 ? round($totals['logsheets'] / $totals['trucksUsed'], 1) : '-'],
            ['Trucks used', $totals['trucksUsed'].' of '.$totals['trucksTotal']],
            ['Total drops', $totals['drops']],
            ['Over-capacity logsheets', $totals['overCapacity']],
        ];

        // already sorted by load used, highest first (same as the page)
        $rows = $perTruck->map(fn (array $truck) => [
            $truck['plate_number'],
            $truck['logsheets'],
            $truck['morning'],
            $truck['afternoon'],
            $truck['avg_volume'],
            $truck['load'] === null ? null : $truck['load'] / 100,
            $truck['peak'],
            $truck['peak_date'] ? Date::dateTimeToExcel(CarbonImmutable::parse($truck['peak_date'])) : null,
            $truck['peak_batch'] ? ucfirst($truck['peak_batch']) : null,
            $truck['capacity'],
            $truck['drops'],
            $truck['over_capacity'],
        ]);

        $total = [
            'Total',
            $totals['logsheets'],
            $perTruck->sum('morning'),
            $perTruck->sum('afternoon'),
            null,
            $totals['load'] === null ? null : $totals['load'] / 100,
            null,
            null,
            null,
            null,
            $totals['drops'],
            $totals['overCapacity'],
        ];

        return [
            new ReportSheet('Summary', ['Item', 'Value'], $summary),
            new ReportSheet(
                'Per truck',
                ['Truck', 'Logsheets', 'Morning', 'Afternoon', 'Avg volume (m³)', 'Avg load used', 'Peak (m³)', 'Peak date', 'Peak batch', 'Capacity (m³)', 'Drops', 'Over capacity'],
                [...$rows->values()->all(), $total],
                [
                    'E' => NumberFormat::FORMAT_NUMBER_0,
                    'F' => '0.0%',
                    'G' => NumberFormat::FORMAT_NUMBER_0,
                    'H' => NumberFormat::FORMAT_DATE_DDMMYYYY,
                    'J' => NumberFormat::FORMAT_NUMBER_00,
                ],
                true,
            ),
        ];
    }
}
