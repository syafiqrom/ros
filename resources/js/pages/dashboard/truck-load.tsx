import { Link } from '@inertiajs/react';
import { format } from 'date-fns';
import { ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { LOAD_BANDS, loadBand } from '@/lib/load-bands';
import { truckUtilisation } from '@/routes/reports';

export type TruckLoadData = {
    trucks: {
        id: number;
        plate_number: string;
        logsheets: number;
        load: number;
    }[];
    fleet_avg: number | null;
};

// Figma shows the top 6. "View all" opens the full report for today.
const MAX_ROWS = 6;

function percent(value: number | null) {
    return value === null ? '-' : `${Math.round(value)}%`;
}

export function TruckLoad({
    data,
    className,
}: {
    data: TruckLoadData;
    className?: string;
}) {
    const today = format(new Date(), 'yyyy-MM-dd');

    return (
        <Card className={className}>
            <CardHeader>
                <CardTitle>Truck load today</CardTitle>
                <CardDescription>
                    Volume loaded vs truck capacity · fleet avg{' '}
                    {percent(data.fleet_avg)}
                </CardDescription>
                <CardAction>
                    <Button
                        variant="outline"
                        size="sm"
                        render={
                            <Link
                                href={truckUtilisation({
                                    query: { from: today, to: today },
                                })}
                            />
                        }
                    >
                        <ArrowUpRight />
                        View all
                    </Button>
                </CardAction>
            </CardHeader>
            <CardContent>
                {data.trucks.length === 0 ? (
                    <p className="py-16 text-center text-sm text-muted-foreground">
                        No logsheets today yet.
                    </p>
                ) : (
                    <ul className="flex flex-col gap-3 text-sm">
                        {data.trucks.slice(0, MAX_ROWS).map((truck) => (
                            <li
                                key={truck.id}
                                className="grid grid-cols-[6rem_1fr_3rem] items-center gap-3"
                            >
                                <span className="font-medium">
                                    {truck.plate_number}
                                </span>
                                <Progress
                                    value={Math.min(truck.load, 100)}
                                    className={loadBand(truck.load).bar}
                                    aria-label={`${truck.plate_number} load`}
                                />
                                <span className="text-right tabular-nums">
                                    {percent(truck.load)}
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </CardContent>
            <CardFooter className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {Object.values(LOAD_BANDS).map((band) => (
                    <span
                        key={band.label}
                        className="flex items-center gap-1.5"
                    >
                        <span className={`size-2 rounded-full ${band.dot}`} />
                        {band.label}
                    </span>
                ))}
            </CardFooter>
        </Card>
    );
}
