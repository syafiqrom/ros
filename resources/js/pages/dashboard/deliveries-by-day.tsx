import { Link } from '@inertiajs/react';
import { format, parseISO } from 'date-fns';
import { ArrowUpRight } from 'lucide-react';
import { Bar, BarChart, XAxis } from 'recharts';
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
import { deliveryPerformance } from '@/routes/reports';

export type DayRow = {
    date: string;
    delivered: number;
    failed: number;
};

// Same colours as Reports › Delivery performance
const chartConfig = {
    delivered: {
        label: 'Delivered',
        theme: { light: '#3b82f6', dark: '#3b82f6' },
    },
    failed: {
        label: 'Failed',
        theme: { light: '#f87171', dark: '#ef4444' },
    },
} satisfies ChartConfig;

// Two-line label under each bar: "Wed" / "23/12"
function DayTick({
    x,
    y,
    payload,
}: {
    x?: number;
    y?: number;
    payload?: { value: string };
}) {
    if (!payload) return null;

    const date = parseISO(payload.value);

    return (
        <text
            x={x}
            y={y}
            textAnchor="middle"
            className="fill-muted-foreground text-xs"
        >
            <tspan x={x} dy="0.71em">
                {format(date, 'EEE')}
            </tspan>
            <tspan x={x} dy="1.2em">
                {format(date, 'dd/MM')}
            </tspan>
        </text>
    );
}

export function DeliveriesByDay({
    days,
    className,
}: {
    days: DayRow[];
    className?: string;
}) {
    const hasData = days.some((day) => day.delivered + day.failed > 0);

    return (
        <Card className={className}>
            <CardHeader>
                <CardTitle>Deliveries · last 7 working days</CardTitle>
                <CardDescription>Delivered vs failed per day</CardDescription>
                {days.length > 0 && (
                    <CardAction>
                        <Button
                            variant="outline"
                            size="sm"
                            render={
                                <Link
                                    href={deliveryPerformance({
                                        query: {
                                            from: days[0].date,
                                            to: days[days.length - 1].date,
                                        },
                                    })}
                                />
                            }
                        >
                            <ArrowUpRight />
                            View all
                        </Button>
                    </CardAction>
                )}
            </CardHeader>
            <CardContent className="flex flex-1 flex-col">
                {hasData ? (
                    <ChartContainer
                        config={chartConfig}
                        className="aspect-auto min-h-56 w-full flex-1"
                    >
                        <BarChart accessibilityLayer data={days}>
                            <XAxis
                                dataKey="date"
                                tickLine={false}
                                axisLine={false}
                                tickMargin={8}
                                height={40}
                                interval={0}
                                tick={<DayTick />}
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
                            <ChartLegend content={<ChartLegendContent />} />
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
                        </BarChart>
                    </ChartContainer>
                ) : (
                    <p className="py-16 text-center text-sm text-muted-foreground">
                        No finished jobs in the last 7 working days.
                    </p>
                )}
            </CardContent>
        </Card>
    );
}
