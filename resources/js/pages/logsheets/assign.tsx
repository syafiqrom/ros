import { Head, router } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { index as logsheetRoute } from '@/routes/logsheets';
import { formatDate, formatTime } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import {
    Card,
    CardTitle,
    CardHeader,
    CardDescription,
    CardContent,
} from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';

type Order = {
    id: number;
    vbeln?: string;
    tzone: string;
    status: string;
    name: string;
    addr1: string;
    addr2: string;
};

type Logsheet = {
    id: number;
    code: string;
    zone: string;
    batch: string | null;
    delivery_date: string | null;
    vehicle?: { id: number; plate_number: string } | null;
    load_time: string | null;
    depart_time: string | null;
};

export type JobOrder = {
    id: number;
    vbeln?: string;
    logsheet_id: number | null;
    order_id: number | null;
    order?: Order | null;
};

type Props = {
    logsheet: Logsheet;
    jobs_in_logsheet: JobOrder[];
    orders_in_zone: Order[];
};

export default function AssignLogsheet({
    logsheet,
    jobs_in_logsheet,
    orders_in_zone,
}: Props) {
    const [orderQuery, setOrderQuery] = useState('');
    const [jobQuery, setJobQuery] = useState('');
    const [selected, setSelected] = useState<Set<number>>(new Set());
    const [processing, setProcessing] = useState(false);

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

    return (
        <>
            <Head title={`Logsheet ${logsheet.code}`} />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div>
                    <h1 className="text-2xl font-bold">{logsheet.code}</h1>
                    <p className="text-muted-foreground capitalize">
                        {formatDate(logsheet.delivery_date)} · {logsheet.batch}{' '}
                        · {logsheet.vehicle?.plate_number} · {logsheet.zone} ·{' '}
                        {formatTime(logsheet.load_time)} ·{' '}
                        {formatTime(logsheet.depart_time)} ·{' '}
                    </p>
                </div>

                <div className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-2">
                    <Card>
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
                                        filteredOrders.map((order, index) => (
                                            <div key={order.id}>
                                                <label className="flex cursor-pointer items-start gap-3 p-3 hover:bg-muted/50">
                                                    <Checkbox
                                                        className="mt-1"
                                                        checked={selected.has(
                                                            order.id,
                                                        )}
                                                        onCheckedChange={() =>
                                                            toggleOrder(
                                                                order.id,
                                                            )
                                                        }
                                                    />
                                                    <div className="min-w-0 flex-1 space-y-1">
                                                        <div className="font-mono text-xs text-muted-foreground">
                                                            {order.vbeln}
                                                        </div>
                                                        <div className="font-semibold">
                                                            {order.name}
                                                        </div>
                                                        <div className="text-xs text-muted-foreground">
                                                            {order.addr1}
                                                        </div>
                                                    </div>
                                                </label>
                                                {index <
                                                    filteredOrders.length -
                                                    1 && <Separator />}
                                            </div>
                                        ))
                                    )}
                                </ScrollArea>

                                <Field orientation="horizontal">
                                    <Button
                                        type="submit"
                                        disabled={
                                            processing || selected.size === 0
                                        }
                                    >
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

                    <Card>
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
                            {/* <Input
                                value={jobQuery}
                                onChange={(e) => setJobQuery(e.target.value)}
                                placeholder="Search DO or customer"
                            /> */}
                            <ScrollArea className="h-[430px]">
                                {filteredJobs.length === 0 ? (
                                    <p className="p-6 text-center text-sm text-muted-foreground">
                                        No jobs found
                                    </p>
                                ) : (
                                    filteredJobs.map((job, index) => (
                                        <div key={job.id}>
                                            <div className="p-3">
                                                <div className="min-w-0 space-y-1">
                                                    <div className="font-mono text-xs text-muted-foreground">
                                                        {job.order?.vbeln}
                                                    </div>
                                                    <div className="font-semibold">
                                                        {job.order?.name}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground">
                                                        {job.order?.addr1}
                                                    </div>
                                                </div>
                                            </div>
                                            {index <
                                                filteredJobs.length - 1 && (
                                                    <Separator />
                                                )}
                                        </div>
                                    ))
                                )}
                            </ScrollArea>

                            <Field orientation="horizontal">
                                <Button type="button">Optimize Route</Button>
                            </Field>
                        </CardContent>
                    </Card>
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
