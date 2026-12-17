import { format, parseISO } from 'date-fns';
import { Head } from '@inertiajs/react';
import {
    ClipboardList,
    Info,
    MapPin,
    Package,
    TriangleAlert,
} from 'lucide-react';
import { formatRange } from '@/components/report-filters';
import { Badge } from '@/components/reui/badge';
import { StatCard } from '@/components/stat-card';
import {
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Progress,
    ProgressLabel,
    ProgressValue,
} from '@/components/ui/progress';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatPercent } from '@/lib/format';
import { deliveryPerformance, truckUtilisation } from '@/routes/reports';
import type { TruckUtilisationProps } from './types';

// Load levels (idea from Detrack), in this project's chart colours
const LOAD_BANDS = {
    low: {
        label: 'Under 50%',
        dot: 'bg-[#71717a]',
        bar: '**:data-[slot=progress-indicator]:bg-[#71717a]',
    },
    medium: {
        label: '50–80%',
        dot: 'bg-[#93c5fd]',
        bar: '**:data-[slot=progress-indicator]:bg-[#93c5fd]',
    },
    high: {
        label: '81–100%',
        dot: 'bg-[#3b82f6]',
        bar: '**:data-[slot=progress-indicator]:bg-[#3b82f6]',
    },
    over: {
        label: 'Over 100%',
        dot: 'bg-[#f87171] dark:bg-[#ef4444]',
        bar: '**:data-[slot=progress-indicator]:bg-[#f87171] dark:**:data-[slot=progress-indicator]:bg-[#ef4444]',
    },
};

function loadBand(load: number | null) {
    const value = load ?? 0;

    if (value > 100) return LOAD_BANDS.over;
    if (value > 80) return LOAD_BANDS.high;
    if (value >= 50) return LOAD_BANDS.medium;

    return LOAD_BANDS.low;
}

export default function TruckUtilisation({
    filters,
    totals,
    perTruck,
}: TruckUtilisationProps) {
    const avgLogsheets =
        totals.trucksUsed > 0 ? totals.logsheets / totals.trucksUsed : null;

    return (
        <>
            <Head title="Truck utilisation" />

            {/* KPI cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 print:grid-cols-4">
                <StatCard
                    label="Avg load used"
                    value={formatPercent(totals.load)}
                    note="Of each truck's capacity"
                    icon={Package}
                />
                <StatCard
                    label="Avg logsheets per truck"
                    value={
                        avgLogsheets === null ? '-' : avgLogsheets.toFixed(1)
                    }
                    note={`${totals.trucksUsed} of ${totals.trucksTotal} trucks used`}
                    icon={ClipboardList}
                />
                <StatCard
                    label="Total drops"
                    value={totals.drops.toLocaleString()}
                    note="Delivered + failed jobs"
                    icon={MapPin}
                />
                <StatCard
                    label="Over-capacity logsheets"
                    value={totals.overCapacity.toLocaleString()}
                    note="Above truck capacity"
                    icon={TriangleAlert}
                />
            </div>

            {/* Utilisation by truck */}
            <Card>
                <CardHeader>
                    <CardTitle>Utilisation by truck</CardTitle>
                    <CardDescription>
                        {formatRange(filters)} · sorted by load used
                    </CardDescription>
                    <CardAction className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        {Object.values(LOAD_BANDS).map((band) => (
                            <span
                                key={band.label}
                                className="flex items-center gap-1.5"
                            >
                                <span
                                    className={`size-2 rounded-full ${band.dot}`}
                                />
                                {band.label}
                            </span>
                        ))}
                    </CardAction>
                </CardHeader>
                <CardContent>
                    {perTruck.length === 0 ? (
                        <p className="py-16 text-center text-sm text-muted-foreground">
                            No logsheets in this range.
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
                                        <TableHead className="w-56">
                                            Avg load used
                                        </TableHead>
                                        <TableHead className="text-right">
                                            Peak
                                        </TableHead>
                                        <TableHead className="text-right">
                                            Capacity
                                        </TableHead>
                                        <TableHead className="text-right">
                                            Drops
                                        </TableHead>
                                        <TableHead className="text-right">
                                            Distance
                                        </TableHead>
                                        <TableHead className="text-right">
                                            Over capacity
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {perTruck.map((truck) => {
                                        const band = loadBand(truck.load);

                                        return (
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
                                                <TableCell>
                                                    <Progress
                                                        value={Math.min(
                                                            truck.load ?? 0,
                                                            100,
                                                        )}
                                                        className={band.bar}
                                                    >
                                                        <ProgressLabel className="font-normal">
                                                            {truck.avg_volume.toFixed(
                                                                1,
                                                            )}{' '}
                                                            m³
                                                        </ProgressLabel>
                                                        <ProgressValue>
                                                            {() =>
                                                                formatPercent(
                                                                    truck.load,
                                                                )
                                                            }
                                                        </ProgressValue>
                                                    </Progress>
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <div>
                                                        {truck.peak.toFixed(1)}{' '}
                                                        m³
                                                    </div>
                                                    {truck.peak_date && (
                                                        <div className="text-xs text-muted-foreground capitalize">
                                                            {format(
                                                                parseISO(
                                                                    truck.peak_date,
                                                                ),
                                                                'd MMM',
                                                            )}{' '}
                                                            · {truck.peak_batch}
                                                        </div>
                                                    )}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {truck.capacity} m³
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {truck.drops.toLocaleString()}
                                                </TableCell>
                                                <TableCell className="text-right text-muted-foreground">
                                                    -
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {truck.over_capacity > 0 ? (
                                                        <Badge variant="destructive-light">
                                                            {
                                                                truck.over_capacity
                                                            }
                                                        </Badge>
                                                    ) : (
                                                        0
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
                <CardFooter className="flex-col items-start gap-2">
                    <p className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Info className="size-3.5 shrink-0" />
                        Avg load used = average m³ loaded per logsheet ÷ truck
                        capacity.
                    </p>
                </CardFooter>
            </Card>
        </>
    );
}

TruckUtilisation.layout = {
    breadcrumbs: [
        { title: 'Reports', href: deliveryPerformance() },
        { title: 'Truck utilisation', href: truckUtilisation() },
    ],
};
