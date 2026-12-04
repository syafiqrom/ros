import { Head } from '@inertiajs/react';
import { columns, type JobOrder } from './columns-show';
import { DataTable } from '@/components/ui/data-table';
import { index as logsheetRoute } from '@/routes/logsheets';
import {
    Card,
    CardHeader,
    CardDescription,
    CardContent,
    CardAction,
} from '@/components/ui/card';
import { CircleDashed, SquareCheckBig, ArchiveX, OctagonX } from 'lucide-react';

type LogsheetWithJobOrders = {
    id: number;
    code: string;
    zone: string;
    batch: string | null;
    delivery_date: string | null;
    vehicle?: { id: number; plate_number: string } | null;
    joborders: JobOrder[];
};

type Props = {
    logsheet: LogsheetWithJobOrders;
    pending_count: number;
    completed_count: number;
    failed_count: number;
    cancelled_count: number;
};

export default function ShowLogsheet({
    logsheet,
    pending_count,
    completed_count,
    failed_count,
    cancelled_count,
}: Props) {
    const stats = [
        { title: 'Pending', value: pending_count, icon: CircleDashed },
        { title: 'Completed', value: completed_count, icon: SquareCheckBig },
        { title: 'Failed', value: failed_count, icon: OctagonX },
        { title: 'Cancelled', value: cancelled_count, icon: ArchiveX },
    ];

    return (
        <>
            <Head title={`Logsheet ${logsheet.code}`} />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div>
                    <h1 className="text-2xl font-bold">{logsheet.code}</h1>
                    <p className="text-muted-foreground">
                        {logsheet.vehicle?.plate_number} - {logsheet.delivery_date}
                    </p>
                </div>

                <div className="grid grid-cols-4 gap-4">
                    {stats.map(({ title, value, icon: Icon }) => (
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
                            </CardContent>
                        </Card>
                    ))}
                </div>

                <DataTable columns={columns} data={logsheet.joborders} />
            </div>
        </>
    );
}

ShowLogsheet.layout = (props: { logsheet: LogsheetWithJobOrders }) => ({
    breadcrumbs: [
        { title: 'Logsheets', href: logsheetRoute() },
        { title: props.logsheet.code, href: '#' },
    ],
});