import { Pie, PieChart } from 'recharts';
import {
    Card,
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
import { cn } from '@/lib/utils';

type Jobs = {
    delivered: number;
    failed: number;
    cancelled: number;
    pending: number;
};

// Same colours as the Reports, so a status looks the same everywhere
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
    pending: {
        label: 'Pending',
        theme: { light: '#e4e4e7', dark: '#3f3f46' },
    },
} satisfies ChartConfig;

const STATUSES = ['delivered', 'failed', 'cancelled', 'pending'] as const;

export function TodaysDrops({
    jobs,
    className,
}: {
    jobs: Jobs;
    className?: string;
}) {
    const total = STATUSES.reduce((sum, status) => sum + jobs[status], 0);

    const data = STATUSES.map((status) => ({
        status,
        count: jobs[status],
        fill: `var(--color-${status})`,
    }));

    return (
        <Card className={className}>
            <CardHeader>
                <CardTitle>Today's drops</CardTitle>
                <CardDescription>All batches · {total} jobs</CardDescription>
            </CardHeader>
            <CardContent>
                {total === 0 ? (
                    <p className="py-16 text-center text-sm text-muted-foreground">
                        No jobs today yet.
                    </p>
                ) : (
                    <div className="flex flex-col items-center gap-6 sm:flex-row">
                        {/* Donut with the total in the middle */}
                        <div className="relative size-40 shrink-0">
                            <ChartContainer
                                config={chartConfig}
                                className="aspect-square size-full"
                            >
                                <PieChart>
                                    <ChartTooltip
                                        content={
                                            <ChartTooltipContent
                                                nameKey="status"
                                                hideLabel
                                            />
                                        }
                                    />
                                    <Pie
                                        data={data}
                                        dataKey="count"
                                        nameKey="status"
                                        innerRadius="70%"
                                        outerRadius="100%"
                                        stroke="var(--card)"
                                        strokeWidth={2}
                                    />
                                </PieChart>
                            </ChartContainer>
                            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                                <span className="text-3xl font-bold tabular-nums">
                                    {total}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                    jobs
                                </span>
                            </div>
                        </div>

                        {/* Legend with counts */}
                        <ul className="flex w-full flex-col gap-2 text-sm">
                            {STATUSES.map((status) => (
                                <li
                                    key={status}
                                    className="flex items-center gap-2"
                                >
                                    <span
                                        className={cn('size-2.5 rounded-sm')}
                                        style={{
                                            background:
                                                chartConfig[status].theme.light,
                                        }}
                                    />
                                    <span className="text-muted-foreground">
                                        {chartConfig[status].label}
                                    </span>
                                    <span className="ml-auto font-medium tabular-nums">
                                        {jobs[status]}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
