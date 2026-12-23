import { Head, router, Link } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
    index as logsheetRoute,
    edit as editLogsheet,
} from '@/routes/logsheets';
import { formatDate, formatTime } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Progress } from '@/components/ui/progress';
import {
    Card,
    CardTitle,
    CardHeader,
    CardAction,
    CardDescription,
    CardContent,
} from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';
import { PanelRightClose, PanelRightOpen, Pencil, Plus } from 'lucide-react';
import {
    Map,
    MapTileLayer,
    MapMarker,
    MapMarkerClusterGroup,
} from '@/components/ui/map';
import { FitBounds, MapResizer } from '@/components/map-helpers';

type Order = {
    id: number;
    vbeln?: string;
    tzone: string;
    status: string;
    name: string;
    addr1: string;
    addr2: string;
    volum?: number;
};

type Logsheet = {
    id: number;
    code: string;
    zone: string;
    batch: string | null;
    delivery_date: string | null;
    vehicle?: {
        id: number;
        plate_number: string;
        capacity_cubic_meter: number | string | null;
    } | null;
    load_time: string | null;
    depart_time: string | null;
    total_volume?: number | string | null;
    status: 'draft' | 'ready' | 'ongoing' | 'completed';
};

export type JobOrder = {
    id: number;
    vbeln?: string;
    logsheet_id: number | null;
    order_id: number | null;
    order?: Order | null;
    volume?: number;
    ordinal?: number | null;
};

type Props = {
    logsheet: Logsheet;
    jobs_in_logsheet: JobOrder[];
    orders_in_zone: Order[];
    job_locations: { id: number; lat: number; lng: number }[];
    map_center: { lat: number; lng: number };
    pending_locations: number;
    missing_locations: number;
};

const statusStyles: Record<Logsheet['status'], string> = {
    draft: 'bg-muted text-muted-foreground',
    ready: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
    ongoing:
        'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
    completed:
        'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
};

export default function AssignLogsheet({
    logsheet,
    jobs_in_logsheet,
    orders_in_zone,
    job_locations,
    pending_locations,
    missing_locations,
    map_center,
}: Props) {
    const [orderQuery, setOrderQuery] = useState('');
    const [jobQuery] = useState('');
    const [selected, setSelected] = useState<Set<number>>(new Set());
    const [processing, setProcessing] = useState(false);
    const [panelOpen, setPanelOpen] = useState(true);

    const filteredOrders = useMemo(() => {
        const q = orderQuery.trim().toLowerCase();
        if (!q) return orders_in_zone;
        return orders_in_zone.filter(
            (o) =>
                o.vbeln?.toLowerCase().includes(q) ||
                o.name?.toLowerCase().includes(q),
        );
    }, [orders_in_zone, orderQuery]);

    const filteredJobs = useMemo(() => {
        const q = jobQuery.trim().toLowerCase();
        if (!q) return jobs_in_logsheet;
        return jobs_in_logsheet.filter(
            (j) =>
                (j.order?.vbeln ?? j.vbeln)?.toLowerCase().includes(q) ||
                j.order?.name?.toLowerCase().includes(q),
        );
    }, [jobs_in_logsheet, jobQuery]);

    const toggleOrder = (id: number) => {
        setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const allFilteredSelected =
        filteredOrders.length > 0 &&
        filteredOrders.every((o) => selected.has(o.id));

    const toggleAll = () => {
        setSelected((prev) => {
            const next = new Set(prev);
            filteredOrders.forEach((o) =>
                allFilteredSelected ? next.delete(o.id) : next.add(o.id),
            );
            return next;
        });
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (selected.size === 0) return;

        router.post(
            `/logsheets/${logsheet.id}/joborders`,
            { order_ids: Array.from(selected) },
            {
                preserveScroll: true,
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
                onSuccess: () => setSelected(new Set()),
            },
        );
    };

    const used = Number(logsheet.total_volume ?? 0);
    const capacity = Number(logsheet.vehicle?.capacity_cubic_meter ?? 0);
    const percent =
        capacity > 0 ? Math.min(100, Math.round((used / capacity) * 100)) : 0;

    const [optimizing, setOptimizing] = useState(false);
    const locked =
        logsheet.status === 'ongoing' || logsheet.status === 'completed';

    const optimizeRoute = () => {
        router.post(
            `/logsheets/${logsheet.id}/optimize`,
            {},
            {
                preserveScroll: true,
                onStart: () => setOptimizing(true),
                onFinish: () => setOptimizing(false),
            },
        );
    };

    useEffect(() => {
        if (!pending_locations) return;

        const timer = setInterval(() => {
            router.reload({
                only: [
                    'job_locations',
                    'pending_locations',
                    'missing_locations',
                ],
            });
        }, 3000);

        return () => clearInterval(timer);
    }, [pending_locations]);

    return (
        <>
            <Head title={`Logsheet ${logsheet.code}`} />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className="flex items-start justify-between gap-4">
                    <div className="grid">
                        <div className="flex items-center gap-2">
                            <h1 className="text-2xl font-bold">
                                {logsheet.code}
                            </h1>
                            <Badge
                                className={cn(
                                    'capitalize',
                                    statusStyles[logsheet.status],
                                )}
                            >
                                {logsheet.status}
                            </Badge>
                        </div>
                        <p className="text-muted-foreground capitalize">
                            {formatDate(logsheet.delivery_date)} ·{' '}
                            {logsheet.batch} · {logsheet.vehicle?.plate_number}{' '}
                            · {logsheet.zone} · {formatTime(logsheet.load_time)}{' '}
                            · {formatTime(logsheet.depart_time)} ·{' '}
                        </p>
                    </div>
                    <Button
                        variant="outline"
                        render={<Link href={editLogsheet(logsheet.id)} />}
                    >
                        <Pencil className="size-4" />
                        Edit Logsheet
                    </Button>
                </div>

                <div className="flex min-h-0 flex-1 flex-col gap-4 md:flex-row">
                    {/* <div className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-2"> */}
                    <Card className="min-w-0 md:flex-1 md:basis-0">
                        <CardHeader>
                            <CardTitle>Unassigned Orders</CardTitle>
                            <CardDescription>
                                {formatDate(logsheet.delivery_date)} · Zone{' '}
                                {logsheet.zone} · {orders_in_zone.length} orders
                            </CardDescription>
                        </CardHeader>

                        <CardContent className="space-y-3">
                            <Input
                                value={orderQuery}
                                onChange={(e) => setOrderQuery(e.target.value)}
                                placeholder="Search DO or customer"
                            />
                            {filteredOrders.length > 0 && (
                                <div className="flex items-center justify-between text-sm">
                                    <label className="flex cursor-pointer items-center gap-2">
                                        <Checkbox
                                            checked={allFilteredSelected}
                                            onCheckedChange={toggleAll}
                                        />
                                        Select all
                                    </label>
                                    <span className="text-muted-foreground">
                                        {selected.size} selected
                                    </span>
                                </div>
                            )}

                            <form onSubmit={submit} className="space-y-3">
                                <ScrollArea className="h-[400px]">
                                    {filteredOrders.length === 0 ? (
                                        <p className="p-6 text-center text-sm text-muted-foreground">
                                            No orders found
                                        </p>
                                    ) : (
                                        <div className="divide-y">
                                            {filteredOrders.map((order) => {
                                                const isSelected = selected.has(
                                                    order.id,
                                                );

                                                return (
                                                    <label
                                                        key={order.id}
                                                        className={`flex cursor-pointer items-start gap-3 px-3 py-2 hover:bg-muted/50 ${
                                                            isSelected
                                                                ? 'bg-muted/50'
                                                                : ''
                                                        }`}
                                                    >
                                                        <Checkbox
                                                            className="mt-1"
                                                            checked={isSelected}
                                                            onCheckedChange={() =>
                                                                toggleOrder(
                                                                    order.id,
                                                                )
                                                            }
                                                        />
                                                        <div className="min-w-0 flex-1 space-y-0.5">
                                                            <div className="flex items-center justify-between gap-2 font-mono text-xs text-muted-foreground">
                                                                <span>
                                                                    {
                                                                        order.vbeln
                                                                    }
                                                                </span>
                                                                <span className="tabular-nums">
                                                                    {Number(
                                                                        order.volum ??
                                                                            0,
                                                                    ).toFixed(
                                                                        2,
                                                                    )}{' '}
                                                                    m³
                                                                </span>
                                                            </div>
                                                            <div className="font-semibold">
                                                                {order.name}
                                                            </div>
                                                            <div className="text-xs text-muted-foreground">
                                                                {order.addr1}
                                                            </div>
                                                        </div>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    )}
                                </ScrollArea>

                                <Field orientation="horizontal">
                                    <Button
                                        type="submit"
                                        disabled={
                                            processing || selected.size === 0
                                        }
                                    >
                                        <Plus />
                                        {processing
                                            ? 'Adding...'
                                            : `Add to Logsheet${selected.size ? ` (${selected.size})` : ''}`}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        disabled={selected.size === 0}
                                        onClick={() => setSelected(new Set())}
                                    >
                                        Cancel
                                    </Button>
                                </Field>
                            </form>
                        </CardContent>
                    </Card>

                    <Card className="min-w-0 md:flex-1 md:basis-0">
                        <CardHeader>
                            <CardTitle>Jobs in This Logsheet</CardTitle>
                            <CardDescription>
                                {formatDate(logsheet.delivery_date)}
                                {logsheet.batch
                                    ? ` · ${logsheet.batch}`
                                    : ''} ·{' '}
                                {jobs_in_logsheet.length} jobs
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <div className="flex w-full min-w-32 flex-col gap-1">
                                <span className="text-sm">
                                    {used.toFixed(1)} / {capacity || '–'} m³
                                </span>
                                <Progress value={percent} className="w-full" />
                            </div>
                            <ScrollArea className="h-[430px]">
                                {filteredJobs.length === 0 ? (
                                    <p className="p-6 text-center text-sm text-muted-foreground">
                                        No jobs found
                                    </p>
                                ) : (
                                    <div className="divide-y">
                                        {filteredJobs.map((job) => (
                                            <div
                                                key={job.id}
                                                className="px-3 py-2"
                                            >
                                                <div className="min-w-0 space-y-0.5">
                                                    <div className="flex items-center justify-between gap-2 font-mono text-xs text-muted-foreground">
                                                        <span>
                                                            {job.order?.vbeln}
                                                        </span>
                                                        <span className="tabular-nums">
                                                            {Number(
                                                                job.volume ?? 0,
                                                            ).toFixed(2)}{' '}
                                                            m³
                                                        </span>
                                                    </div>
                                                    <div className="font-semibold">
                                                        {job.ordinal
                                                            ? `${job.ordinal}. `
                                                            : ''}
                                                        {job.order?.name}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground">
                                                        {job.order?.addr1}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </ScrollArea>

                            <Field orientation="horizontal">
                                <Button
                                    type="button"
                                    onClick={optimizeRoute}
                                    disabled={
                                        optimizing ||
                                        processing ||
                                        locked ||
                                        jobs_in_logsheet.length === 0
                                    }
                                >
                                    {optimizing
                                        ? 'Optimizing...'
                                        : 'Optimize Route'}
                                </Button>
                            </Field>
                        </CardContent>
                    </Card>

                    {/* Collapsible Right Side Panel */}
                    <aside
                        className={cn(
                            'hidden min-w-0 transition-[flex-basis,flex-grow] duration-300 ease-in-out lg:block',
                            panelOpen ? 'flex-[1_1_0%]' : 'flex-[0_0_3.5rem]',
                        )}
                    >
                        <Card className="h-full overflow-hidden">
                            <CardHeader className={cn(!panelOpen && 'px-0')}>
                                {panelOpen && (
                                    <CardTitle>Route Details</CardTitle>
                                )}
                                {panelOpen &&
                                    (pending_locations > 0 ||
                                        missing_locations > 0) && (
                                        <CardDescription>
                                            {pending_locations} locating ·{' '}
                                            {missing_locations} not found
                                        </CardDescription>
                                    )}

                                {panelOpen ? (
                                    <CardAction>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => setPanelOpen(false)}
                                            aria-label="Collapse panel"
                                            aria-expanded={true}
                                        >
                                            <PanelRightClose className="size-4" />
                                        </Button>
                                    </CardAction>
                                ) : (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="mx-auto"
                                        onClick={() => setPanelOpen(true)}
                                        aria-label="Expand panel"
                                        aria-expanded={false}
                                    >
                                        <PanelRightOpen className="size-4" />
                                    </Button>
                                )}
                            </CardHeader>

                            <CardContent
                                className={cn(
                                    'min-h-0 flex-1 p-0 transition-opacity duration-200',
                                    panelOpen
                                        ? 'opacity-100 delay-100'
                                        : 'pointer-events-none opacity-0',
                                )}
                            >
                                <div className="h-full min-w-80">
                                    <Map
                                        center={map_center}
                                        zoom={10}
                                        className="h-full w-full"
                                    >
                                        <MapResizer />
                                        <FitBounds points={job_locations} />

                                        <MapTileLayer />
                                        <MapMarkerClusterGroup>
                                            {job_locations.map((v) => (
                                                <MapMarker
                                                    key={v.id}
                                                    position={{
                                                        lat: v.lat,
                                                        lng: v.lng,
                                                    }}
                                                />
                                            ))}
                                        </MapMarkerClusterGroup>
                                    </Map>
                                </div>
                            </CardContent>
                        </Card>
                    </aside>
                </div>
            </div>
        </>
    );
}

AssignLogsheet.layout = (props: { logsheet: Logsheet }) => ({
    breadcrumbs: [
        { title: 'Logsheets', href: logsheetRoute() },
        { title: props.logsheet.code, href: '#' },
    ],
});
