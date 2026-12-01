import * as React from 'react';
import { Head } from '@inertiajs/react';
import { columns, type JobOrder } from './columns';
import { DataTable } from '@/components/ui/data-table';
import { index as joborderRoute } from '@/routes/joborders';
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

JobOrderPage.layout = {
    breadcrumbs: [{ title: 'Jobs', href: joborderRoute() }],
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

export default function JobOrderPage({ joborders }: { joborders: JobOrder[] }) {
    const [date, setDate] = React.useState<Date | undefined>();
    const [status, setStatus] = React.useState('all');
    const [zone, setZone] = React.useState<string | null>(null);

    const filteredJobOrders = React.useMemo(() => {
        return joborders.filter((row) => {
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
    }, [joborders, date, status, zone]);

    return (
        <>
            <Head title="JobOrder" />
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
                    filterColumn="code"
                    filterPlaceholder="Search DO number"
                    filters={
                        <>
                            <Tabs value={status} onValueChange={setStatus}>
                                <TabsList>
                                    <TabsTrigger value="all">All</TabsTrigger>
                                    <TabsTrigger value="pending">
                                        Pending
                                    </TabsTrigger>
                                    <TabsTrigger value="delivered">
                                        Delivered
                                    </TabsTrigger>
                                    <TabsTrigger value="failed">
                                        Failed
                                    </TabsTrigger>
                                    <TabsTrigger value="cancelled">
                                        Cancelled
                                    </TabsTrigger>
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
