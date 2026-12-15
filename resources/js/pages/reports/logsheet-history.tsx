import * as React from 'react';
import { Head, router } from '@inertiajs/react';
import { columns, type Logsheet } from './logsheet-history-columns';
import { DataTable } from '@/components/ui/data-table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DatePicker } from '@/components/date-picker';
import { Button } from '@/components/ui/button';
import { isSameDay, parseISO } from 'date-fns';
import { Printer } from 'lucide-react';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { deliveryPerformance, logsheetHistory } from '@/routes/reports';

LogsheetHistory.layout = {
    breadcrumbs: [
        { title: 'Reports', href: deliveryPerformance() },
        { title: 'Logsheet History', href: logsheetHistory() },
    ],
};

type Option = { label: string; value: string | null };

export default function LogsheetHistory({
    logsheets,
}: {
    logsheets: Logsheet[];
}) {
    const status = 'completed';
    const [date, setDate] = React.useState<Date | undefined>();
    const [zone, setZone] = React.useState<string | null>(null);
    const [truck, setTruck] = React.useState<string | null>(null);

    const zoneItems = React.useMemo<Option[]>(() => {
        const zones = new Set<string>();
        for (const row of logsheets) {
            if (row.zone) zones.add(row.zone);
        }
        return [
            { label: 'All zones', value: null },
            ...[...zones].sort().map((z) => ({ label: z, value: z })),
        ];
    }, [logsheets]);

    const truckItems = React.useMemo<Option[]>(() => {
        const plates = new Set<string>();
        for (const row of logsheets) {
            if (row.vehicle?.plate_number) plates.add(row.vehicle.plate_number);
        }
        return [
            { label: 'All trucks', value: null },
            ...[...plates].sort().map((p) => ({ label: p, value: p })),
        ];
    }, [logsheets]);

    const matchingLogsheets = React.useMemo(
        () =>
            logsheets.filter((row) => {
                if (
                    date &&
                    !(
                        row.delivery_date &&
                        isSameDay(parseISO(row.delivery_date), date)
                    )
                )
                    return false;
                if (zone && row.zone !== zone) return false;
                if (truck && row.vehicle?.plate_number !== truck) return false;
                return true;
            }),
        [logsheets, date, zone, truck],
    );

    const filteredLogsheets = React.useMemo(
        () =>
            status === 'completed'
                ? matchingLogsheets
                : matchingLogsheets.filter((row) => row.status === status),
        [matchingLogsheets, status],
    );

    return (
        <>
            <Head title="Logsheet" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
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
                    <Tabs value="logsheet-history">
                        <TabsList className="max-w-full overflow-x-auto">
                            <TabsTrigger
                                value="delivery-performance"
                                onClick={() =>
                                    router.get(deliveryPerformance().url)
                                }
                            >
                                Delivery performance
                            </TabsTrigger>
                            <TabsTrigger value="failed-deliveries" disabled>
                                Failed deliveries
                            </TabsTrigger>
                            <TabsTrigger value="truck-utilisation" disabled>
                                Truck utilisation
                            </TabsTrigger>
                            <TabsTrigger
                                value="logsheet-history"
                                onClick={() =>
                                    router.get(logsheetHistory().url)
                                }
                            >
                                Logsheet History
                            </TabsTrigger>
                        </TabsList>
                    </Tabs>

                    {/* <ReportFilters
                        url={deliveryPerformance().url}
                        filters={filters}
                        vehicles={vehicles}
                        zones={zones}
                        maxDays={maxDays}
                    /> */}
                </div>

                <DataTable
                    columns={columns}
                    data={filteredLogsheets}
                    searchColumn="logsheet"
                    searchPlaceholder="Search"
                    filters={
                        <>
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
