import * as React from 'react';
import { Head, Link } from '@inertiajs/react';
import { columns, type Logsheet } from './columns';
import { DataTable } from '@/components/ui/data-table';
import { index as logsheetRoute, create } from '@/routes/logsheets';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DatePicker } from '@/components/date-picker';
import { Button } from '@/components/ui/button';

import {
    Card,
    CardHeader,
    CardDescription,
    CardContent,
} from '@/components/ui/card';
import { isSameDay, parseISO } from 'date-fns';
import { Plus, Box, CircleDashed, ClipboardList, Layers } from 'lucide-react';
import { CardAction } from '@/components/ui/card';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

LogsheetPage.layout = {
    breadcrumbs: [{ title: 'Logsheet', href: logsheetRoute() }],
};

type Option = { label: string; value: string | null };

const STATUS_TABS = [
    { value: 'all', label: 'All' },
    { value: 'draft', label: 'Draft' },
    { value: 'ready', label: 'Ready' },
    { value: 'ongoing', label: 'Ongoing' },
    { value: 'completed', label: 'Completed' },
] as const;

type Stats = {
    ongoing: number;
    today_total: number;
    drops_done: number;
    drops_total: number;
    unassigned_count: number;
    unassigned_volume: number;
    trucks_with_sheet: number;
    trucks_total: number;
};

export default function LogsheetPage({
    logsheets,
    stats: s,
}: {
    logsheets: Logsheet[];
    stats: Stats;
}) {
    const [date, setDate] = React.useState<Date | undefined>();
    const [status, setStatus] = React.useState('all');
    const [zone, setZone] = React.useState<string | null>(null);
    const [truck, setTruck] = React.useState<string | null>(null);
    const [batch, setBatch] = React.useState('all');

    const stats = [
        {
            title: 'Ongoing',
            value: String(s.ongoing),
            description: `of ${s.today_total} logsheets today`,
            icon: Box,
        },
        {
            title: 'Drops done',
            value: `${s.drops_done} / ${s.drops_total}`,
            description: `${s.drops_total ? Math.round((s.drops_done / s.drops_total) * 100) : 0}% of today's drops`,
            icon: CircleDashed,
        },
        {
            title: 'Unassigned jobs',
            value: String(s.unassigned_count),
            description: `${s.unassigned_volume.toFixed(1)} m³ still to plan`,
            icon: ClipboardList,
        },
        {
            title: 'Trucks',
            value: `${s.trucks_with_sheet} / ${s.trucks_total}`,
            description: `${s.trucks_total - s.trucks_with_sheet} without logsheet`,
            icon: Layers,
        },
    ];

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
                if (batch !== 'all' && row.batch !== batch) return false;
                return true;
            }),
        [logsheets, date, zone, truck, batch],
    );

    const counts = React.useMemo(() => {
        const result: Record<string, number> = {
            all: matchingLogsheets.length,
            draft: 0,
            ready: 0,
            ongoing: 0,
            completed: 0,
        };
        for (const row of matchingLogsheets) {
            result[row.status]++;
        }
        return result;
    }, [matchingLogsheets]);

    const filteredLogsheets = React.useMemo(
        () =>
            status === 'all'
                ? matchingLogsheets
                : matchingLogsheets.filter((row) => row.status === status),
        [matchingLogsheets, status],
    );

    return (
        <>
            <Head title="Logsheet" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className="flex items-start justify-between gap-4">
                    <div className="grid">
                        <h1 className="text-2xl font-bold">Logsheets</h1>
                        <p className="text-muted-foreground">
                            Plan each truck's run. One logsheet = one truck, one zone, one batch.
                        </p>
                    </div>

                    <Button render={<Link href={create()} />}>
                        <Plus className='size-4' />
                        Create logsheet
                    </Button>
                </div>

                {/* Cards */}
                <div className="grid grid-cols-4 gap-4">
                    {stats.map(({ title, value, description, icon: Icon }) => (
                        <Card key={title} size="sm">
                            <CardHeader>
                                <CardDescription>{title}</CardDescription>
                                <CardAction>
                                    <Icon className="size-5 text-muted-foreground" />
                                </CardAction>
                            </CardHeader>
                            <CardContent>
                                <div className="text-3xl font-bold tracking-tight text-foreground">
                                    {value}
                                </div>
                                <CardDescription>{description}</CardDescription>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                <DataTable
                    columns={columns}
                    data={filteredLogsheets}
                    searchColumn="logsheet"
                    searchPlaceholder="Search"
                    filters={
                        <>
                            <Tabs value={status} onValueChange={setStatus}>
                                <TabsList>
                                    {STATUS_TABS.map((tab) => (
                                        <TabsTrigger
                                            key={tab.value}
                                            value={tab.value}
                                        >
                                            {tab.label}
                                            <span className="ml-1 text-muted-foreground">
                                                ({counts[tab.value]})
                                            </span>
                                        </TabsTrigger>
                                    ))}
                                </TabsList>
                            </Tabs>

                            {/* <Tabs value={batch} onValueChange={setBatch}>
                                <TabsList>
                                    <TabsTrigger value="all">All</TabsTrigger>
                                    <TabsTrigger value="morning">
                                        Morning
                                    </TabsTrigger>
                                    <TabsTrigger value="afternoon">
                                        Afternoon
                                    </TabsTrigger>
                                </TabsList>
                            </Tabs> */}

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
