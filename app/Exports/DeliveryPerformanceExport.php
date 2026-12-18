<?php

namespace App\Exports;

use Carbon\CarbonImmutable;
use Maatwebsite\Excel\Concerns\Export;
use Maatwebsite\Excel\Concerns\WithMultipleSheets;
use PhpOffice\PhpSpreadsheet\Shared\Date;
use PhpOffice\PhpSpreadsheet\Style\NumberFormat;

class DeliveryPerformanceExport implements Export, WithMultipleSheets
{
    /**
     * @param  array<int, array{0: string, 1: string}>  $filters  "Label, value" lines for the Summary sheet
     * @param  array<string, mixed>  $data  from ReportController::deliveryPerformanceData()
     */
    public function __construct(
        private array $filters,
        private array $data,
    ) {}

    public function sheets(): array
    {
        $totals = $this->data['totals'];
        $completed = $totals['delivered'] + $totals['failed'];
        $success = self::success($totals);

        $summary = [
            ...$this->filters,
            ['', ''],
            ['Jobs completed', $completed],
            ['Delivered', $totals['delivered']],
            ['Failed', $totals['failed']],
            ['Success rate', $success === null ? '-' : round($success * 100, 1).'%'],
            ['Cancelled', $totals['cancelled']],
            ['Logsheets', $totals['logsheets']],
            ['Avg drops per logsheet', $totals['logsheets'] > 0 ? round($completed / $totals['logsheets'], 1) : '-'],
        ];

        $perDay = collect($this->data['perDay'])->map(fn (array $day) => [
            Date::dateTimeToExcel(CarbonImmutable::parse($day['date'])),
            $day['delivered'] + $day['failed'],
            $day['delivered'],
            $day['failed'],
            self::success($day),
            $day['cancelled'],
        ]);

        // same order as the page: best success rate first
        $perTruck = collect($this->data['perTruck'])
            ->sortByDesc(fn (array $truck) => self::success($truck) ?? -1)
            ->map(fn (array $truck) => [
                $truck['plate_number'],
                $truck['logsheets'],
                $truck['morning'],
                $truck['afternoon'],
                $truck['delivered'] + $truck['failed'],
                $truck['delivered'],
                $truck['failed'],
                self::success($truck),
                $truck['cancelled'],
            ]);

        $dayTotal = ['Total', $completed, $totals['delivered'], $totals['failed'], $success, $totals['cancelled']];

        $truckTotal = [
            'Total',
            $totals['logsheets'],
            collect($this->data['perTruck'])->sum('morning'),
            collect($this->data['perTruck'])->sum('afternoon'),
            $completed,
            $totals['delivered'],
            $totals['failed'],
            $success,
            $totals['cancelled'],
        ];

        return [
            new ReportSheet('Summary', ['Item', 'Value'], $summary),
            new ReportSheet(
                'Per day',
                ['Date', 'Jobs', 'Delivered', 'Failed', 'Success', 'Cancelled'],
                [...$perDay->values()->all(), $dayTotal],
                ['A' => NumberFormat::FORMAT_DATE_DDMMYYYY, 'E' => NumberFormat::FORMAT_PERCENTAGE_0],
                true,
            ),
            new ReportSheet(
                'Per truck',
                ['Truck', 'Logsheets', 'Morning', 'Afternoon', 'Jobs', 'Delivered', 'Failed', 'Success', 'Cancelled'],
                [...$perTruck->values()->all(), $truckTotal],
                ['H' => NumberFormat::FORMAT_PERCENTAGE_0],
                true,
            ),
        ];
    }

    /**
     * Delivered out of delivered + failed, as a fraction (0.94), or null with no jobs.
     *
     * @param  array<string, int>  $row
     */
    private static function success(array $row): ?float
    {
        $jobs = $row['delivered'] + $row['failed'];

        return $jobs > 0 ? $row['delivered'] / $jobs : null;
    }
}
