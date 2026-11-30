import * as React from 'react';
import { Head } from '@inertiajs/react';
import { columns, type Order } from './columns';
import { DataTable } from '@/components/ui/data-table';
import { index as orderRoute, store } from '@/routes/orders';
import { ImportPopover } from '@/components/import-popover';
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

OrderPage.layout = {
    breadcrumbs: [{ title: 'Order', href: orderRoute() }],
};

const stats = [
    {
        title: 'Orders for 30 Nov',
        value: '148',
        description: 'Imported today 17:55',
        icon: Box,
    },
    {
        title: 'Unassigned',
        value: '37',
        description: 'incl. 5 re-deliveries',
        icon: CircleDashed,
    },
    {
        title: 'Assigned to logsheets',
        value: '111',
        description: 'across 8 logsheets',
        icon: ClipboardList,
    },
    {
        title: 'Total volume',
        value: '196.4 m³',
        description: 'Unassigned 41.8 m³',
        icon: Layers,
    },
];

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

export default function OrderPage({ orders }: { orders: Order[] }) {
    const [date, setDate] = React.useState<Date | undefined>();
    const [status, setStatus] = React.useState('unassigned');
    const [zone, setZone] = React.useState<string | null>(null);

    // Filter kpi_reports by Est Delivery Date
    const filteredOrders = React.useMemo(() => {
        return orders.filter((row) => {
            if (date && !(row.pdate && isSameDay(parseISO(row.pdate), date)))
                return false;
            if (status !== 'all' && row.status !== status) return false; // adjust to your field name
            if (zone && row.tzone !== zone) return false; // adjust to your field name
            return true;
        });
    }, [orders, date, status, zone]);

    return (
        <>
            <Head title="Order" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div>
                    <h1 className="text-2xl font-bold">Orders</h1>
                    <p className="text-muted-foreground">
                        Delivery orders imported from Excel. Add unassigned
                        orders to a logsheet to create jobs.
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
                    data={filteredOrders}
                    filterColumn="vbeln"
                    filterPlaceholder="Search Daikin DO..."
                    filters={
                        <>
                            <Tabs value={status} onValueChange={setStatus}>
                                <TabsList>
                                    <TabsTrigger value="unassigned">
                                        Unassigned
                                    </TabsTrigger>
                                    <TabsTrigger value="assigned">
                                        Assigned
                                    </TabsTrigger>
                                    <TabsTrigger value="all">All</TabsTrigger>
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
                                                key={item.value}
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
                    toolbar={
                        <ImportPopover
                            title="Import Order"
                            description="Select Order files to import."
                            accept=".xlsx,.xls,.csv,.txt"
                            route={store().url}
                            statusUrl={(id) => `/orders/import/${id}/status`}
                        />
                    }
                />
            </div>
        </>
    );
}
