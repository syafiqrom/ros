import * as React from 'react';
import { Head } from '@inertiajs/react';
import { isSameDay, parseISO } from 'date-fns';
import { DatePicker } from '@/components/date-picker';
import { DataTable } from '@/components/ui/data-table';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { index as joborderRoute } from '@/routes/joborders';
import { columns, type JobOrder } from './columns';

JobOrderPage.layout = {
    breadcrumbs: [{ title: 'Jobs', href: joborderRoute() }],
};

type Option = { label: string; value: string | null };

const STATUS_TABS = [
    { value: 'all', label: 'All' },
    { value: 'pending', label: 'Pending' },
    { value: 'delivered', label: 'Delivered' },
    { value: 'failed', label: 'Failed' },
    { value: 'cancelled', label: 'Cancelled' },
] as const;

export default function JobOrderPage({ joborders }: { joborders: JobOrder[] }) {
    const [status, setStatus] = React.useState('all');
    const [batch, setBatch] = React.useState('all');
    const [date, setDate] = React.useState<Date | undefined>();
    const [truck, setTruck] = React.useState<string | null>(null);
    const [zone, setZone] = React.useState<string | null>(null);

    const zoneItems = React.useMemo<Option[]>(() => {
        const zones = new Set<string>();
        for (const row of joborders) {
            if (row.logsheet?.zone) zones.add(row.logsheet.zone);
        }
        return [
            { label: 'All zones', value: null },
            ...[...zones].sort().map((z) => ({ label: z, value: z })),
        ];
    }, [joborders]);

    const truckItems = React.useMemo<Option[]>(() => {
        const plates = new Set<string>();
        for (const row of joborders) {
            const plate = row.logsheet?.vehicle?.plate_number;
            if (plate) plates.add(plate);
        }
        return [
            { label: 'All trucks', value: null },
            ...[...plates].sort().map((p) => ({ label: p, value: p })),
        ];
    }, [joborders]);

    // Every filter EXCEPT the status tab, so the tab counts stay correct
    const matchingJobOrders = React.useMemo(
        () =>
            joborders.filter((row) => {
                const logsheet = row.logsheet;
                if (
                    date &&
                    !(
                        logsheet?.delivery_date &&
                        isSameDay(parseISO(logsheet.delivery_date), date)
                    )
                )
                    return false;
                if (zone && logsheet?.zone !== zone) return false;
                if (truck && logsheet?.vehicle?.plate_number !== truck)
                    return false;
                if (batch !== 'all' && logsheet?.batch !== batch) return false;
                return true;
            }),
        [joborders, date, zone, truck, batch],
    );

    const counts = React.useMemo(() => {
        const result: Record<string, number> = {
            all: matchingJobOrders.length,
            pending: 0,
            delivered: 0,
            failed: 0,
            cancelled: 0,
        };
        for (const row of matchingJobOrders) {
            result[row.status]++;
        }
        return result;
    }, [matchingJobOrders]);

    const statusItems = React.useMemo<Option[]>(
        () =>
            STATUS_TABS.map((tab) => ({
                label: `${tab.label} (${counts[tab.value]})`,
                value: tab.value,
            })),
        [counts],
    );

    const filteredJobOrders = React.useMemo(
        () =>
            status === 'all'
                ? matchingJobOrders
                : matchingJobOrders.filter((row) => row.status === status),
        [matchingJobOrders, status],
    );

    return (
        <>
            <Head title="Jobs" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div>
                    <h1 className="text-2xl font-bold">Jobs</h1>
                    <p className="text-muted-foreground">
                        Every delivery drop across logsheets. One DO = one job.
                    </p>
                </div>

                <DataTable
                    columns={columns}
                    data={filteredJobOrders}
                    searchColumn="vbeln"
                    searchPlaceholder="Search DO number"
                    filters={
                        <>
                            <Select
                                items={statusItems}
                                value={status}
                                onValueChange={(value) =>
                                    setStatus(value ?? 'all')
                                }
                            >
                                <SelectTrigger className="w-40">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectGroup>
                                        {statusItems.map((item) => (
                                            <SelectItem
                                                key={item.label}
                                                value={item.value}
                                            >
                                                {item.label}
                                            </SelectItem>
                                        ))}
                                    </SelectGroup>
                                </SelectContent>
                            </Select>

                            <Tabs value={batch} onValueChange={setBatch}>
                                <TabsList>
                                    <TabsTrigger value="all">All</TabsTrigger>
                                    <TabsTrigger value="morning">
                                        Morning
                                    </TabsTrigger>
                                    <TabsTrigger value="afternoon">
                                        Afternoon
                                    </TabsTrigger>
                                </TabsList>
                            </Tabs>

                            <DatePicker value={date} onChange={setDate} />

                            <Select
                                items={truckItems}
                                value={truck}
                                onValueChange={setTruck}
                            >
                                <SelectTrigger className="w-40">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectGroup>
                                        {truckItems.map((item) => (
                                            <SelectItem
                                                key={item.label}
                                                value={item.value}
                                            >
                                                {item.label}
                                            </SelectItem>
                                        ))}
                                    </SelectGroup>
                                </SelectContent>
                            </Select>

                            <Select
                                items={zoneItems}
                                value={zone}
                                onValueChange={setZone}
                            >
                                <SelectTrigger className="w-36">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectGroup>
                                        {zoneItems.map((item) => (
                                            <SelectItem
                                                key={item.label}
                                                value={item.value}
                                            >
                                                {item.label}
                                            </SelectItem>
                                        ))}
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                        </>
                    }
                />
            </div>
        </>
    );
}
