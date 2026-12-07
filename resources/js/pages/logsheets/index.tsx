import * as React from 'react';
import { Head } from '@inertiajs/react';
import { columns, type Logsheet } from './columns';
import { DataTable } from '@/components/ui/data-table';
import { index as logsheetRoute } from '@/routes/logsheets';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DatePicker } from '@/components/date-picker';
import {
    Card,
    CardHeader,
    CardDescription,
    CardContent,
} from '@/components/ui/card';
import { isSameDay, parseISO } from 'date-fns';
import { Box, CircleDashed, ClipboardList, Layers } from 'lucide-react';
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

// TODO replace to truck
const items = [
    { label: 'Select a zone', value: null },
    { label: 'L01', value: 'L01' },
    { label: 'L02', value: 'L02' },
    { label: 'L03', value: 'L03' },
    { label: 'L04', value: 'L04' },
    { label: 'L05', value: 'L05' },
    { label: 'L06', value: 'L06' },
    { label: 'L07', value: 'L07' },
    { label: 'L08', value: 'L08' },
    { label: 'L09', value: 'L09' },
    { label: 'L10', value: 'L10' },
    { label: 'L11', value: 'L11' },
    { label: 'L12', value: 'L12' },
    { label: 'L13', value: 'L13' },
];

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

    const filteredLogsheets = React.useMemo(() => {
        return logsheets.filter((row) => {
            if (
                date &&
                !(
                    row.delivery_date &&
                    isSameDay(parseISO(row.delivery_date), date)
                )
            )
                return false;
            if (zone && row.zone !== zone) return false;
            if (status !== 'all' && row.status !== status) return false;
            return true;
        });
    }, [logsheets, date, status, zone]);

    return (
        <>
            <Head title="Logsheet" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div>
                    <h1 className="text-2xl font-bold">Logsheets</h1>
                    <p className="text-muted-foreground">
                        Plan each truck's run. One logsheet = one truck, one
                        zone, one batch.
                    </p>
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
                    filterColumn="code"
                    filterPlaceholder="Search Logsheet"
                    filters={
                        <>
                            <Tabs value={status} onValueChange={setStatus}>
                                <TabsList>
                                    <TabsTrigger value="all">All</TabsTrigger>
                                    <TabsTrigger value="draft">
                                        Draft
                                    </TabsTrigger>
                                    <TabsTrigger value="ready">
                                        Ready
                                    </TabsTrigger>
                                    <TabsTrigger value="ongoing">
                                        Ongoing
                                    </TabsTrigger>
                                </TabsList>
                            </Tabs>

                            <DatePicker value={date} onChange={setDate} />

                            <Select
                                items={items}
                                value={zone}
                                onValueChange={setZone}
                            >
                                <SelectTrigger className="w-48">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="w-48">
                                    <SelectGroup>
                                        {items.map((item) => (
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
