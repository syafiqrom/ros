import * as React from 'react';
import { Head, Link } from '@inertiajs/react';
import { columns, type Order } from './columns';
import { DataTable } from '@/components/ui/data-table';
import { formatDate, formatDateTime } from '@/lib/format';
import { Badge } from '@/components/ui/badge';
import {
    index as orderRoute,
    importMethod as importRoute,
} from '@/routes/orders';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DatePicker } from '@/components/date-picker';
import {
    Card,
    CardAction,
    CardHeader,
    CardDescription,
    CardContent,
} from '@/components/ui/card';
import { isSameDay, parseISO } from 'date-fns';
import { File, Box, CircleDashed, ClipboardList, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

OrderPage.layout = {
    breadcrumbs: [{ title: 'Order', href: orderRoute() }],
};

type OrderPageProps = {
    orders: Order[];
    today_order_count: number;
    today_unassigned_order_count: number;
    today_assigned_order_count: number;
    today_logsheet_count: number;
    today_total_volume: string;
    today_unassigned_volume: string;
    last_imported_time: string | null;
    today_last_imported_time: string | null;
    last_imported_order_count: number;

    counts: {
        new: number;
        assigned: number;
        all: number;
    };
};

const items = [
    { label: 'Select a zone', value: null },
    ...Array.from({ length: 13 }, (_, i) => {
        const v = `L${String(i + 1).padStart(2, '0')}`;
        return { label: v, value: v };
    }),
];

export default function OrderPage({
    orders,
    today_order_count,
    today_unassigned_order_count,
    today_assigned_order_count,
    today_logsheet_count,
    today_total_volume,
    today_unassigned_volume,
    last_imported_time,
    last_imported_order_count,
    counts,
}: OrderPageProps) {
    const [date, setDate] = React.useState<Date | undefined>();
    const [status, setStatus] = React.useState('new');
    const [zone, setZone] = React.useState<string | null>(null);

    const stats = [
        {
            title: `Orders for ${formatDate(new Date().toISOString())}`,
            value: String(today_order_count),
            description: `${today_unassigned_order_count} new (not yet assigned)`,
            icon: Box,
        },
        {
            title: 'New imported orders',
            value: String(last_imported_order_count),
            description: last_imported_time
                ? `Last imported ${formatDateTime(last_imported_time)}`
                : 'No imports yet',
            icon: CircleDashed,
        },
        {
            title: 'Assigned to logsheets',
            value: String(today_assigned_order_count),
            description: `Across ${today_logsheet_count} logsheets`,
            icon: ClipboardList,
        },
        {
            title: 'Total volume',
            value: `${today_total_volume} m³`,
            description: `Unassigned ${today_unassigned_volume} m³`,
            icon: Layers,
        },
    ];

    const filteredOrders = React.useMemo(() => {
        return orders.filter((row) => {
            if (date && !(row.pdate && isSameDay(parseISO(row.pdate), date)))
                return false;
            if (status !== 'all' && row.status !== status) return false;
            if (zone && row.tzone !== zone) return false;
            return true;
        });
    }, [orders, date, status, zone]);

    return (
        <>
            <Head title="Order" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className="flex items-start justify-between gap-4">
                    <div className="grid gap-2">
                        <h1 className="text-2xl font-bold">Orders</h1>
                        <p className="text-muted-foreground">
                            Delivery orders imported from Excel. Add unassigned
                            orders to a logsheet to create jobs.
                        </p>
                    </div>
                    <Button render={<Link href={importRoute()} />}>
                        <File className="size-4" />
                        Import DO Excel
                    </Button>
                </div>

                {/* Cards */}
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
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
                    data={filteredOrders}
                    searchColumn="vbeln"
                    searchPlaceholder="Search DO Number..."
                    filters={
                        <>
                            <Tabs value={status} onValueChange={setStatus}>
                                <TabsList>
                                    <TabsTrigger value="new" className="gap-2">
                                        New
                                        <Badge variant="secondary">
                                            {counts.new}
                                        </Badge>
                                    </TabsTrigger>
                                    <TabsTrigger
                                        value="assigned"
                                        className="gap-2"
                                    >
                                        Assigned
                                        <Badge variant="secondary">
                                            {counts.assigned}
                                        </Badge>
                                    </TabsTrigger>
                                    <TabsTrigger value="all" className="gap-2">
                                        All
                                        <Badge variant="secondary">
                                            {counts.all}
                                        </Badge>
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
