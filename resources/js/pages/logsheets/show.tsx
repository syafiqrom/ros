import { Head, Link } from '@inertiajs/react';
import { columns, type JobOrder } from './columns-job';
import { DataTable } from '@/components/ui/data-table';
import { index as logsheetRoute } from '@/routes/logsheets';
import {
    Card,
    CardHeader,
    CardDescription,
    CardContent,
    CardAction,
} from '@/components/ui/card';
import {
    ArchiveX,
    ArrowLeft,
    CircleDashed,
    OctagonX,
    Radar,
    SquareCheckBig,
    Sunrise,
    Sunset,
    Truck,
} from 'lucide-react';
import type { ComponentProps } from 'react';
import { format, parseISO } from 'date-fns';
import { Badge } from '@/components/reui/badge';
import { Button } from '@/components/ui/button';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';

type Logsheet = {
    id: number;
    code: string;
    zone: string;
    batch: string | null;
    delivery_date: string | null;
    status: 'draft' | 'ready' | 'ongoing' | 'completed';
    vehicle?: { id: number; plate_number: string } | null;
    joborders: JobOrder[];
};

type Props = {
    logsheet: Logsheet;
    pending_count: number;
    delivered_count: number;
    failed_count: number;
    cancelled_count: number;
};

const logsheetStatusBadge: Record<
    Logsheet['status'],
    { label: string; variant: ComponentProps<typeof Badge>['variant'] }
> = {
    draft: { label: 'Draft', variant: 'outline' },
    ready: { label: 'Ready', variant: 'info-light' },
    ongoing: { label: 'Ongoing', variant: 'warning-light' },
    completed: { label: 'Completed', variant: 'success-light' },
};

export default function ShowLogsheet({
    logsheet,
    pending_count,
    delivered_count,
    failed_count,
    cancelled_count,
}: Props) {
    const stats = [
        { title: 'Pending', value: pending_count, icon: CircleDashed },
        { title: 'Delivered', value: delivered_count, icon: SquareCheckBig },
        { title: 'Failed', value: failed_count, icon: OctagonX },
        { title: 'Cancelled', value: cancelled_count, icon: ArchiveX },
    ];

    const status = logsheetStatusBadge[logsheet.status];
    const BatchIcon = logsheet.batch === 'afternoon' ? Sunset : Sunrise;

    return (
        <>
            <Head title={`Logsheet ${logsheet.code}`} />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className="flex flex-wrap items-center gap-3">
                    <Button
                        variant="outline"
                        size="icon"
                        render={<Link href={logsheetRoute()} />}
                    >
                        <ArrowLeft />
                    </Button>

                    <div className="flex flex-1 flex-wrap items-center gap-2">
                        <h1 className="text-2xl font-bold">{logsheet.code}</h1>
                        <Badge variant={status.variant}>{status.label}</Badge>
                        {logsheet.delivery_date && (
                            <Badge variant="warning-light" size="xl">
                                <BatchIcon />
                                {format(
                                    parseISO(logsheet.delivery_date),
                                    'EEE, d MMM yyyy',
                                )}
                                <span className="capitalize">
                                    · {logsheet.batch} batch
                                </span>
                            </Badge>
                        )}
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Truck className="size-4" />
                            <span className="font-medium text-foreground">
                                {logsheet.vehicle?.plate_number ?? 'No truck'}
                            </span>
                            <Badge variant="outline">{logsheet.zone}</Badge>
                        </div>
                    </div>

                    <Tooltip>
                        <TooltipTrigger render={<span />}>
                            <Button variant="outline" disabled>
                                <Radar />
                                Track truck
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>TODO: Live tracking</TooltipContent>
                    </Tooltip>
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

ShowLogsheet.layout = (props: { logsheet: Logsheet }) => ({
    breadcrumbs: [
        { title: 'Logsheets', href: logsheetRoute() },
        { title: props.logsheet.code, href: '#' },
    ],
});
