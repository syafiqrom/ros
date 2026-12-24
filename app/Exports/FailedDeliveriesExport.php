<?php

namespace App\Exports;

use Carbon\CarbonImmutable;
use Maatwebsite\Excel\Concerns\Export;
use Maatwebsite\Excel\Concerns\WithMultipleSheets;
use PhpOffice\PhpSpreadsheet\Shared\Date;
use PhpOffice\PhpSpreadsheet\Style\NumberFormat;

class FailedDeliveriesExport implements Export, WithMultipleSheets
{
    /**
     * @param  array<int, array{0: string, 1: string}>  $filters  "Label, value" lines for the Summary sheet
     * @param  array<string, mixed>  $data  from ReportController::failedDeliveriesData()
     */
    public function __construct(
        private array $filters,
        private array $data,
    ) {}

    public function sheets(): array
    {
        $failed = $this->data['totals']['failed'];
        $completed = $this->data['totals']['completed'];

        $summary = [
            ...$this->filters,
            ['', ''],
            ['Failed', $failed],
            ['Jobs completed', $completed],
            ['Failure rate', $completed > 0 ? round($failed / $completed * 100, 1).'%' : '-'],
            ['Repeat customers (2+ failed DOs)', count($this->data['repeatCustomers'])],
        ];

        // share of all failures, as a fraction (0.25) so Excel shows 25%
        $byReason = collect($this->data['byReason'])->map(fn (array $reason) => [
            $reason['label'],
            $reason['count'],
            $failed > 0 ? $reason['count'] / $failed : null,
        ]);

        $failedJobs = collect($this->data['failedJobs'])->map(fn (array $job) => [
            $job['vbeln'],
            $job['customer'],
            Date::dateTimeToExcel(CarbonImmutable::parse($job['date'])),
            $job['truck'],
            $job['reason'],
        ]);

        return [
            new ReportSheet('Summary', ['Item', 'Value'], $summary),
            new ReportSheet(
                'By reason',
                ['Reason', 'Failed', 'Percentage'],
                [...$byReason->values()->all(), ['Total', $failed, $failed > 0 ? 1 : null]],
                ['C' => NumberFormat::FORMAT_PERCENTAGE_0],
                true,
            ),
            new ReportSheet(
                'Failed DOs',
                ['DO no.', 'Customer', 'Date', 'Truck', 'Reason'],
                $failedJobs->values()->all(),
                ['C' => NumberFormat::FORMAT_DATE_DDMMYYYY],
                textColumns: ['A'],
            ),
        ];
    }
}
