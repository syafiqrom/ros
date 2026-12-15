import { Head } from '@inertiajs/react';
import {
    CircleAlert,
    CircleX,
    Maximize2,
    Minimize2,
    Percent,
    Search,
    Users,
} from 'lucide-react';
import { StatCard } from '@/components/stat-card';
import { Bar, BarChart, LabelList, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import type { LabelProps } from 'recharts';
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
    ChartTooltip,
    ChartTooltipContent,
} from '@/components/ui/chart';
import type { ChartConfig } from '@/components/ui/chart';
import { formatPercent } from '@/lib/format';
import { formatRange } from '@/components/report-filters';
import { DataTable } from '@/components/ui/data-table';
import { failedColumns } from './columns-failed';
import { failedDeliveries } from '@/routes/reports';
import type { FailedDeliveriesProps } from './types';
import { useState } from 'react';
import {
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
} from '@/components/ui/input-group';

const reasonChartConfig = {
    count: {
        label: 'Failures',
        theme: { light: '#f87171', dark: '#ef4444' },
    },
} satisfies ChartConfig;

export default function FailedDeliveries({
    filters,
    totals,
    byReason,
    repeatCustomers,
    failedJobs,
}: FailedDeliveriesProps) {
    const [chartExpanded, setChartExpanded] = useState(false);
    const failureRate =
        totals.completed > 0 ? (totals.failed / totals.completed) * 100 : null;

    // Share of all failures, e.g. 59 of 189 → 31.2%
    const share = (count: number) =>
        totals.failed > 0 ? (count / totals.failed) * 100 : null;

    const topReason = byReason[0] ?? null;
    const reasonData = byReason.map((reason) => ({
        ...reason,
        summary: `${reason.count} · ${formatPercent(share(reason.count))}`,
    }));

    const [search, setSearch] = useState('');
    const query = search.trim().toLowerCase();

    const visibleJobs =
        query === ''
            ? failedJobs
            : failedJobs.filter(
                  (job) =>
                      job.vbeln.toLowerCase().includes(query) ||
                      (job.customer ?? '').toLowerCase().includes(query) ||
                      job.reason.toLowerCase().includes(query),
              );

    return (
        <>
            <Head title="Failed deliveries" />

            {/* KPI cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    label="Failed DOs"
                    value={totals.failed.toLocaleString()}
                    note={`Out of ${totals.completed.toLocaleString()} completed jobs`}
                    icon={CircleX}
                />
                <StatCard
                    label="Failure rate"
                    value={formatPercent(failureRate)}
                    note="Failed out of delivered + failed"
                    icon={Percent}
                />
                <StatCard
                    label="Top reason"
                    value={topReason?.label ?? '-'}
                    note={
                        topReason
                            ? `${topReason.count} of ${totals.failed} failures · ${formatPercent(share(topReason.count))}`
                            : 'No failures in this range'
                    }
                    icon={CircleAlert}
                />
                <StatCard
                    label="Repeat-failure customers"
                    value={repeatCustomers.toLocaleString()}
                    note="2 or more failed DOs this period"
                    icon={Users}
                />
            </div>

            <div className="grid gap-4 lg:grid-cols-5">
                {/* Failures by reason */}
                <Card
                    className={
                        chartExpanded ? 'lg:col-span-5' : 'lg:col-span-2'
                    }
                >
                    <CardHeader>
                        <CardTitle>Failures by reason</CardTitle>
                        <CardDescription>
                            Driver-selected reason
                        </CardDescription>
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
                                    setChartExpanded((expanded) => !expanded)
                                }
                                className="hidden lg:inline-flex"
                            >
                                {chartExpanded ? <Minimize2 /> : <Maximize2 />}
                            </Button>
                        </CardAction>
                    </CardHeader>
                    <CardContent>
                        <ChartContainer
                            config={reasonChartConfig}
                            className="aspect-auto w-full"
                            style={{ height: byReason.length * 52 }}
                        >
                            <BarChart
                                accessibilityLayer
                                data={reasonData}
                                layout="vertical"
                                barSize={12}
                                margin={{ top: 0, right: 72, left: 0 }}
                            >
                                <YAxis dataKey="label" type="category" hide />
                                <XAxis dataKey="count" type="number" hide />
                                <ChartTooltip
                                    cursor={false}
                                    content={
                                        <ChartTooltipContent indicator="line" />
                                    }
                                />
                                <Bar
                                    dataKey="count"
                                    fill="var(--color-count)"
                                    radius={4}
                                >
                                    <LabelList
                                        dataKey="label"
                                        content={ReasonLabel}
                                    />
                                    <LabelList
                                        dataKey="summary"
                                        position="right"
                                        offset={8}
                                        className="fill-muted-foreground"
                                        fontSize={13}
                                    />
                                </Bar>
                            </BarChart>
                        </ChartContainer>
                    </CardContent>
                </Card>

                {/* Failed DOs */}
                <Card
                    className={
                        chartExpanded ? 'lg:col-span-5' : 'lg:col-span-3'
                    }
                >
                    <CardHeader>
                        <CardTitle>Failed DOs</CardTitle>
                        <CardDescription>
                            {formatRange(filters)} · newest first
                        </CardDescription>
                        <CardAction>
                            <InputGroup className="w-44 sm:w-56">
                                <InputGroupAddon>
                                    <Search />
                                </InputGroupAddon>
                                <InputGroupInput
                                    placeholder="Search"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </InputGroup>
                        </CardAction>
                    </CardHeader>
                    <CardContent>
                        <DataTable columns={failedColumns} data={visibleJobs} />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

FailedDeliveries.layout = {
    breadcrumbs: [
        { title: 'Reports', href: failedDeliveries() },
        { title: 'Failed deliveries', href: failedDeliveries() },
    ],
};

function ReasonLabel({ x, y, value }: LabelProps) {
    return (
        <text
            x={Number(x)}
            y={Number(y) - 8}
            className="fill-foreground"
            fontSize={14}
        >
            {value}
        </text>
    );
}
