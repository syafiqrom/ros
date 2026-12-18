import { Head } from '@inertiajs/react';
import { format, parseISO } from 'date-fns';
import {
    Ban,
    ChartColumnStacked,
    CircleCheck,
    ClipboardList,
    ListChecks,
    TableIcon,
} from 'lucide-react';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { formatRange } from '@/components/report-filters';
import {
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    ChartContainer,
    ChartLegend,
    ChartLegendContent,
    ChartTooltip,
    ChartTooltipContent,
} from '@/components/ui/chart';
import type { ChartConfig } from '@/components/ui/chart';
import { formatPercent } from '@/lib/format';
import { StatCard } from '@/components/stat-card';
import {
    Table,
    TableBody,
    TableCell,
    TableFooter,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { deliveryPerformance } from '@/routes/reports';
import type { DeliveryPerformanceProps } from './types';

const chartConfig = {
    delivered: {
        label: 'Delivered',
        theme: { light: '#3b82f6', dark: '#3b82f6' },
    },
    failed: {
        label: 'Failed',
        theme: { light: '#f87171', dark: '#ef4444' },
    },
    cancelled: {
        label: 'Cancelled',
        theme: { light: '#71717a', dark: '#71717a' },
    },
} satisfies ChartConfig;

export default function DeliveryPerformance({
    filters,
    totals,
    perDay,
    perTruck,
}: DeliveryPerformanceProps) {
    const [dayView, setDayView] = useState<'chart' | 'table'>('chart');
    const completed = totals.delivered + totals.failed;
    const allDrops = completed + totals.cancelled;
    const successRate =
        completed > 0 ? (totals.delivered / completed) * 100 : null;
    const cancelledShare =
        allDrops > 0 ? (totals.cancelled / allDrops) * 100 : null;
    const avgDrops = totals.logsheets > 0 ? completed / totals.logsheets : null;

    const hasDayData = perDay.some(
        (day) => day.delivered + day.failed + day.cancelled > 0,
    );

    const truckRows = perTruck
        .map((truck) => {
            const jobs = truck.delivered + truck.failed;

            return {
                ...truck,
                jobs,
                success: jobs > 0 ? (truck.delivered / jobs) * 100 : null,
            };
        })
        .sort((a, b) => (b.success ?? -1) - (a.success ?? -1));

    const batchTotals = perTruck.reduce(
        (sum, truck) => ({
            morning: sum.morning + truck.morning,
            afternoon: sum.afternoon + truck.afternoon,
        }),
        { morning: 0, afternoon: 0 },
    );

    return (
        <>
            <Head title="Delivery performance" />

            {/* KPI cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 print:grid-cols-4">
                <StatCard
                    label="Jobs completed"
                    value={completed.toLocaleString()}
                    note={`${totals.delivered.toLocaleString()} delivered · ${totals.failed.toLocaleString()} failed`}
                    icon={ListChecks}
                />
                <StatCard
                    label="Success rate"
                    value={formatPercent(successRate)}
                    note="Delivered out of jobs completed"
                    icon={CircleCheck}
                />
                <StatCard
                    label="Cancelled"
                    value={totals.cancelled.toLocaleString()}
                    note={`${formatPercent(cancelledShare)} of all drops`}
                    icon={Ban}
                />
                <StatCard
                    label="Avg drops per logsheet"
                    value={avgDrops === null ? '-' : avgDrops.toFixed(1)}
                    note={`${totals.logsheets.toLocaleString()} logsheets`}
                    icon={ClipboardList}
                />
            </div>

            <div className="grid gap-4">
                {/* Deliveries per day */}
                <Card>
                    <CardHeader>
                        <CardTitle>Deliveries per day</CardTitle>
                        <CardDescription>Working days only</CardDescription>
                        <CardAction className="print:hidden">
                            <ToggleGroup
                                variant="outline"
                                size="sm"
                                value={[dayView]}
                                onValueChange={(values) => {
                                    const view = values[0];

                                    // Ignore clicks that turn the selected button off
                                    if (view === 'chart' || view === 'table') {
                                        setDayView(view);
                                    }
                                }}
                            >
                                <ToggleGroupItem
                                    value="chart"
                                    aria-label="Show as chart"
                                    title="Chart"
                                >
                                    <ChartColumnStacked />
                                </ToggleGroupItem>
                                <ToggleGroupItem
                                    value="table"
                                    aria-label="Show as table"
                                    title="Table"
                                >
                                    <TableIcon />
                                </ToggleGroupItem>
                            </ToggleGroup>
                        </CardAction>
                    </CardHeader>
                    <CardContent className="flex flex-1 flex-col">
                        {hasDayData && dayView === 'table' ? (
                            <DayTable rows={perDay} />
                        ) : hasDayData ? (
                            <ChartContainer
                                config={chartConfig}
                                className="aspect-auto min-h-72 w-full flex-1"
                            >
                                <BarChart
                                    accessibilityLayer
                                    data={perDay}
                                    maxBarSize={90}
                                >
                                    <CartesianGrid vertical={false} />
                                    <XAxis
                                        dataKey="date"
                                        tickLine={false}
                                        axisLine={false}
                                        tickMargin={8}
                                        tickFormatter={(value: string) =>
                                            format(parseISO(value), 'd MMM')
                                        }
                                    />
                                    <YAxis
                                        allowDecimals={false}
                                        tickLine={false}
                                        axisLine={false}
                                        width={32}
                                    />
                                    <ChartTooltip
                                        content={
                                            <ChartTooltipContent
                                                labelFormatter={(value) =>
                                                    typeof value === 'string'
                                                        ? format(
                                                              parseISO(value),
                                                              'EEE, d MMM',
                                                          )
                                                        : ''
                                                }
                                            />
                                        }
                                    />
                                    <ChartLegend
                                        content={<ChartLegendContent />}
                                    />
                                    <Bar
                                        dataKey="delivered"
                                        stackId="jobs"
                                        fill="var(--color-delivered)"
                                        stroke="var(--card)"
                                        strokeWidth={2}
                                        radius={[4, 4, 4, 4]}
                                    />
                                    <Bar
                                        dataKey="failed"
                                        stackId="jobs"
                                        fill="var(--color-failed)"
                                        stroke="var(--card)"
                                        strokeWidth={2}
                                        radius={[4, 4, 4, 4]}
                                    />
                                    <Bar
                                        dataKey="cancelled"
                                        stackId="jobs"
                                        fill="var(--color-cancelled)"
                                        stroke="var(--card)"
                                        strokeWidth={2}
                                        radius={[4, 4, 4, 4]}
                                    />
                                </BarChart>
                            </ChartContainer>
                        ) : (
                            <p className="py-16 text-center text-sm text-muted-foreground">
                                No finished jobs in this range.
                            </p>
                        )}
                    </CardContent>
                </Card>

                {/* Performance by truck */}
                <Card>
                    <CardHeader>
                        <CardTitle>Performance by truck</CardTitle>
                        <CardDescription>
                            {formatRange(filters)} · sorted by success rate
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {truckRows.length === 0 ? (
                            <p className="py-16 text-center text-sm text-muted-foreground">
                                No finished jobs in this range.
                            </p>
                        ) : (
                            <div className="overflow-hidden rounded-md border">
                                <Table className="tabular-nums">
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Truck</TableHead>
                                            <TableHead className="text-right">
                                                Logsheets
                                            </TableHead>
                                            <TableHead className="text-right">
                                                Morning
                                            </TableHead>
                                            <TableHead className="text-right">
                                                Afternoon
                                            </TableHead>
                                            <TableHead className="text-right">
                                                Jobs
                                            </TableHead>
                                            <TableHead className="text-right">
                                                Delivered
                                            </TableHead>
                                            <TableHead className="text-right">
                                                Failed
                                            </TableHead>
                                            <TableHead className="text-right">
                                                Success
                                            </TableHead>
                                            <TableHead className="text-right">
                                                Cancelled
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {truckRows.map((truck) => (
                                            <TableRow key={truck.id}>
                                                <TableCell className="font-medium">
                                                    {truck.plate_number}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {truck.logsheets}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {truck.morning}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {truck.afternoon}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {truck.jobs.toLocaleString()}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {truck.delivered.toLocaleString()}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {truck.failed.toLocaleString()}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {formatPercent(
                                                        truck.success,
                                                    )}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {truck.cancelled}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                    <TableFooter>
                                        <TableRow className="font-semibold">
                                            <TableCell>Total</TableCell>
                                            <TableCell className="text-right">
                                                {totals.logsheets.toLocaleString()}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {batchTotals.morning.toLocaleString()}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {batchTotals.afternoon.toLocaleString()}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {completed.toLocaleString()}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {totals.delivered.toLocaleString()}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {totals.failed.toLocaleString()}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {formatPercent(successRate)}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {totals.cancelled.toLocaleString()}
                                            </TableCell>
                                        </TableRow>
                                    </TableFooter>
                                </Table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

DeliveryPerformance.layout = {
    breadcrumbs: [
        { title: 'Reports', href: deliveryPerformance() },
        { title: 'Delivery performance', href: deliveryPerformance() },
    ],
};


// Deliveries per day as numbers (the chart's "Table" view)
function DayTable({ rows }: { rows: DeliveryPerformanceProps['perDay'] }) {
    const sum = rows.reduce(
        (total, day) => ({
            delivered: total.delivered + day.delivered,
            failed: total.failed + day.failed,
            cancelled: total.cancelled + day.cancelled,
        }),
        { delivered: 0, failed: 0, cancelled: 0 },
    );

    // Same rule as the KPI: delivered out of delivered + failed
    const success = (delivered: number, failed: number) =>
        delivered + failed > 0
            ? (delivered / (delivered + failed)) * 100
            : null;

    return (
        <div className="overflow-hidden rounded-md border">
            <Table className="tabular-nums">
                <TableHeader>
                    <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead className="text-right">Jobs</TableHead>
                        <TableHead className="text-right">Delivered</TableHead>
                        <TableHead className="text-right">Failed</TableHead>
                        <TableHead className="text-right">Success</TableHead>
                        <TableHead className="text-right">Cancelled</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {rows.map((day) => (
                        <TableRow key={day.date}>
                            <TableCell>
                                {format(parseISO(day.date), 'EEE, d MMM')}
                            </TableCell>
                            <TableCell className="text-right">
                                {day.delivered + day.failed}
                            </TableCell>
                            <TableCell className="text-right">
                                {day.delivered}
                            </TableCell>
                            <TableCell className="text-right">
                                {day.failed}
                            </TableCell>
                            <TableCell className="text-right">
                                {formatPercent(
                                    success(day.delivered, day.failed),
                                )}
                            </TableCell>
                            <TableCell className="text-right">
                                {day.cancelled}
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
                <TableFooter>
                    <TableRow className="font-semibold">
                        <TableCell>Total</TableCell>
                        <TableCell className="text-right">
                            {(sum.delivered + sum.failed).toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right">
                            {sum.delivered.toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right">
                            {sum.failed.toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right">
                            {formatPercent(success(sum.delivered, sum.failed))}
                        </TableCell>
                        <TableCell className="text-right">
                            {sum.cancelled.toLocaleString()}
                        </TableCell>
                    </TableRow>
                </TableFooter>
            </Table>
        </div>
    );
}
