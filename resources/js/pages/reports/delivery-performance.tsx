import { Head } from '@inertiajs/react';
import { format, parseISO } from 'date-fns';
import {
    Ban,
    CircleCheck,
    ClipboardList,
    ListChecks,
    Maximize2,
    Minimize2,
    Printer,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { formatRange, ReportFilters } from '@/components/report-filters';
import { Button } from '@/components/ui/button';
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
import {
    Table,
    TableBody,
    TableCell,
    TableFooter,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
    vehicles,
    zones,
    maxDays,
}: DeliveryPerformanceProps) {
    const [chartExpanded, setChartExpanded] = useState(false);

    const completed = totals.delivered + totals.failed;
    const allDrops = completed + totals.cancelled;
    const successRate =
        completed > 0 ? (totals.delivered / completed) * 100 : null;
    const cancelledShare =
        allDrops > 0 ? (totals.cancelled / allDrops) * 100 : null;
    const avgDrops = totals.logsheets > 0 ? completed / totals.logsheets : null;

    const percent = (value: number | null) =>
        value === null ? '—' : `${value.toFixed(1)}%`;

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

            <div className="flex flex-col gap-4 p-4">
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold">Reports</h1>
                        <p className="text-sm text-muted-foreground">
                            Based on finished jobs (delivered, failed or
                            cancelled).
                        </p>
                    </div>
                    <Button variant="outline" onClick={() => window.print()}>
                        <Printer />
                        Print
                    </Button>
                </div>

                {/* Tabs + filters */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <Tabs value="delivery-performance">
                        <TabsList className="max-w-full overflow-x-auto">
                            <TabsTrigger value="delivery-performance">
                                Delivery performance
                            </TabsTrigger>
                            <TabsTrigger value="failed-deliveries" disabled>
                                Failed deliveries
                            </TabsTrigger>
                            <TabsTrigger value="truck-utilisation" disabled>
                                Truck utilisation
                            </TabsTrigger>
                            <TabsTrigger value="logsheet-history" disabled>
                                Logsheet history
                            </TabsTrigger>
                        </TabsList>
                    </Tabs>

                    <ReportFilters
                        url={deliveryPerformance().url}
                        filters={filters}
                        vehicles={vehicles}
                        zones={zones}
                        maxDays={maxDays}
                    />
                </div>

                {/* KPI cards */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                        label="Jobs completed"
                        value={completed.toLocaleString()}
                        note={`${totals.delivered.toLocaleString()} delivered · ${totals.failed.toLocaleString()} failed`}
                        icon={ListChecks}
                    />
                    <StatCard
                        label="Success rate"
                        value={percent(successRate)}
                        note="Delivered out of jobs completed"
                        icon={CircleCheck}
                    />
                    <StatCard
                        label="Cancelled"
                        value={totals.cancelled.toLocaleString()}
                        note={`${percent(cancelledShare)} of all drops`}
                        icon={Ban}
                    />
                    <StatCard
                        label="Avg drops per logsheet"
                        value={avgDrops === null ? '—' : avgDrops.toFixed(1)}
                        note={`${totals.logsheets.toLocaleString()} logsheets`}
                        icon={ClipboardList}
                    />
                </div>

                <div className="grid gap-4 lg:grid-cols-5">
                    {/* Deliveries per day */}
                    <Card
                        className={
                            chartExpanded ? 'lg:col-span-5' : 'lg:col-span-2'
                        }
                    >
                        <CardHeader>
                            <CardTitle>Deliveries per day</CardTitle>
                            <CardDescription>Working days only</CardDescription>
                            <CardAction>
                                <Button
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label={
                                        chartExpanded
                                            ? 'Shrink chart'
                                            : 'Expand chart'
                                    }
                                    title={
                                        chartExpanded
                                            ? 'Shrink chart'
                                            : 'Expand chart'
                                    }
                                    onClick={() =>
                                        setChartExpanded(
                                            (expanded) => !expanded,
                                        )
                                    }
                                    className="hidden lg:inline-flex"
                                >
                                    {chartExpanded ? (
                                        <Minimize2 />
                                    ) : (
                                        <Maximize2 />
                                    )}
                                </Button>
                            </CardAction>
                        </CardHeader>
                        <CardContent className="flex flex-1 flex-col">
                            {hasDayData ? (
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
                                                        typeof value ===
                                                        'string'
                                                            ? format(
                                                                  parseISO(
                                                                      value,
                                                                  ),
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
                    <Card
                        className={
                            chartExpanded ? 'lg:col-span-5' : 'lg:col-span-3'
                        }
                    >
                        <CardHeader>
                            <CardTitle>Performance by truck</CardTitle>
                            <CardDescription>
                                {formatRange(filters)} · sorted by success rate
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="px-0">
                            {truckRows.length === 0 ? (
                                <p className="py-16 text-center text-sm text-muted-foreground">
                                    No finished jobs in this range.
                                </p>
                            ) : (
                                <Table className="tabular-nums">
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="pl-6">
                                                Truck
                                            </TableHead>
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
                                            <TableHead className="pr-6 text-right">
                                                Cancelled
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {truckRows.map((truck) => (
                                            <TableRow key={truck.id}>
                                                <TableCell className="pl-6 font-medium">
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
                                                    {percent(truck.success)}
                                                </TableCell>
                                                <TableCell className="pr-6 text-right">
                                                    {truck.cancelled}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                    <TableFooter>
                                        <TableRow className="font-semibold">
                                            <TableCell className="pl-6">
                                                Total
                                            </TableCell>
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
                                                {percent(successRate)}
                                            </TableCell>
                                            <TableCell className="pr-6 text-right">
                                                {totals.cancelled.toLocaleString()}
                                            </TableCell>
                                        </TableRow>
                                    </TableFooter>
                                </Table>
                            )}
                        </CardContent>
                    </Card>
                </div>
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

function StatCard({
    label,
    value,
    note,
    icon: Icon,
}: {
    label: string;
    value: string;
    note: string;
    icon: LucideIcon;
}) {
    return (
        <Card size="sm">
            <CardHeader>
                <CardDescription>{label}</CardDescription>
                <CardAction>
                    <Icon className="size-4 text-muted-foreground" />
                </CardAction>
                <div className="text-2xl font-semibold tabular-nums">
                    {value}
                </div>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
                {note}
            </CardContent>
        </Card>
    );
}
