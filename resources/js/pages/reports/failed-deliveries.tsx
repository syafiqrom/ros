import { Button } from '@/components/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Head } from '@inertiajs/react';
import { CircleAlert, CircleX, Percent, Search, Users, X } from 'lucide-react';
import { StatCard } from '@/components/stat-card';
import { Bar, BarChart, LabelList, XAxis, YAxis } from 'recharts';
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
import { formatDate, formatPercent } from '@/lib/format';
import { formatRange } from '@/components/report-filters';
import { DataTable } from '@/components/ui/data-table';
import { failedColumns } from './columns-failed';
import { failedDeliveries } from '@/routes/reports';
import type { FailedDeliveriesProps } from './types';
import { useRef, useState } from 'react';
import {
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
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
    const failureRate =
        totals.completed > 0 ? (totals.failed / totals.completed) * 100 : null;

    // Share of all failures, e.g. 59 of 189 → 31.2%
    const share = (count: number) =>
        totals.failed > 0 ? (count / totals.failed) * 100 : null;

    const topReason = byReason[0] ?? null;
    const reasonData = byReason.map((reason) => ({
        ...reason,
        summary: formatPercent(share(reason.count)),
    }));

    const [search, setSearch] = useState('');
    const [showRepeat, setShowRepeat] = useState(false);
    const failedDosRef = useRef<HTMLDivElement>(null);

    // Click a customer: show only their failed DOs below. Click again to clear.
    const pickCustomer = (customer: string) => {
        if (search === customer) {
            setSearch('');
            return;
        }

        setSearch(customer);
        failedDosRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
        });
    };

    // Hiding the customer list also removes the customer filter it set
    const toggleRepeat = () => {
        if (
            showRepeat &&
            repeatCustomers.some((row) => row.customer === search)
        ) {
            setSearch('');
        }

        setShowRepeat(!showRepeat);
    };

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
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 print:grid-cols-4">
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
                    value={repeatCustomers.length.toLocaleString()}
                    note="2 or more failed DOs this period"
                    icon={Users}
                    action={
                        repeatCustomers.length > 0 && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={toggleRepeat}
                            >
                                {showRepeat
                                    ? 'Hide customers'
                                    : 'View customers'}
                            </Button>
                        )
                    }
                />
            </div>

            <div className={`grid gap-4 ${showRepeat ? 'lg:grid-cols-2' : ''}`}>
                {/* Failures by reason */}
                <Card>
                    <CardHeader>
                        <CardTitle>Failures by reason</CardTitle>
                        <CardDescription>
                            Driver-selected reason
                        </CardDescription>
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
                                margin={{ top: 0, right: 48, left: 0 }}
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

                {/* Repeat-failure customers */}
                {showRepeat && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Repeat-failure customers</CardTitle>
                            <CardDescription>
                                {formatRange(filters)} · click a customer to see
                                their DOs
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="max-h-96 overflow-y-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Customer</TableHead>
                                        <TableHead className="text-right">
                                            Failed DOs
                                        </TableHead>
                                        <TableHead>Last failed</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {repeatCustomers.map((row) => (
                                        <TableRow
                                            key={row.customer}
                                            onClick={() =>
                                                pickCustomer(row.customer)
                                            }
                                            data-state={
                                                search === row.customer
                                                    ? 'selected'
                                                    : undefined
                                            }
                                            className="cursor-pointer"
                                        >
                                            <TableCell className="max-w-64 truncate">
                                                {row.customer}
                                            </TableCell>
                                            <TableCell className="text-right tabular-nums">
                                                {row.failed_dos}
                                            </TableCell>
                                            <TableCell>
                                                {formatDate(row.last_failed)}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                )}
            </div>

            {/* Failed DOs */}
            <Card ref={failedDosRef} className="scroll-mt-4">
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
                            {search !== '' && (
                                <InputGroupAddon align="inline-end">
                                    <InputGroupButton
                                        size="icon-xs"
                                        aria-label="Clear search"
                                        onClick={() => setSearch('')}
                                    >
                                        <X />
                                    </InputGroupButton>
                                </InputGroupAddon>
                            )}
                        </InputGroup>
                    </CardAction>
                </CardHeader>
                <CardContent>
                    <DataTable columns={failedColumns} data={visibleJobs} />
                </CardContent>
            </Card>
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
