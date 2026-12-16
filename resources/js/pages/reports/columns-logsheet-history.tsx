'use client';

import { createColumnHelper } from '@tanstack/react-table';
import type { ComponentProps } from 'react';
import { Badge } from '@/components/reui/badge';
import { Printer, Eye, FileDown } from 'lucide-react';
import { Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { formatDate, formatTime } from '@/lib/format';
import { show } from '@/routes/logsheets';

import { type DataTableFeatures } from '@/components/ui/data-table-features';

export type Logsheet = {
    id: number;
    code: string;
    batch: string;
    vehicle_id: number | string | null;
    vehicle?: {
        id: number;
        plate_number: string;
        capacity_cubic_meter: number;
    } | null;
    zone: string | null;
    delivery_date: string | null;
    load_time: string | null;
    depart_time: string | null;
    status: 'draft' | 'ready' | 'ongoing' | 'completed';
    notes: string | null;
    job_orders_count: number;
    jobs_done_count: number;
    total_volume: number | null;
};

export const logsheetStatusBadge: Record<
    Logsheet['status'],
    { label: string; variant: ComponentProps<typeof Badge>['variant'] }
> = {
    draft: { label: 'Draft', variant: 'outline' },
    ready: { label: 'Ready', variant: 'info-light' },
    ongoing: { label: 'Ongoing', variant: 'warning-light' },
    completed: { label: 'Completed', variant: 'success-light' },
};

const columnHelper = createColumnHelper<DataTableFeatures, Logsheet>();

export const columns = columnHelper.columns([
    columnHelper.accessor('code', {
        header: 'Logsheet',
        cell: ({ getValue }) => (
            <span className="font-bold underline">{getValue()}</span>
        ),
    }),

    columnHelper.accessor('delivery_date', {
        header: 'Date',
        cell: ({ getValue }) => formatDate(getValue()),
    }),

    columnHelper.accessor('batch', {
        header: 'Batch',
        cell: ({ getValue }) => (
            <span className="capitalize">{getValue()}</span>
        ),
    }),

    columnHelper.accessor((row) => row.vehicle?.plate_number, {
        id: 'vehicle',
        header: 'Truck',
        cell: ({ row }) => (
            <span className="font-bold">
                {row.original.vehicle?.plate_number}
            </span>
        ),
    }),

    columnHelper.accessor('zone', {
        header: 'Zone',
        cell: ({ getValue }) => {
            const value = getValue();
            return value ? <Badge variant="outline">{value}</Badge> : null;
        },
    }),

    columnHelper.display({
        id: 'jobs',
        header: 'Jobs',
        cell: ({ row }) => {
            const { jobs_done_count, job_orders_count } = row.original;
            return (
                <span className="flex items-center gap-2">
                    <Badge variant="secondary">
                        {jobs_done_count} / {job_orders_count}
                    </Badge>

                    {/* display if there is a failed job in this logsheet */}
                    {/* <Badge variant="destructive-light">X Failed</Badge> */}
                </span>
            );
        },
    }),

    columnHelper.display({
        id: 'time',
        header: 'Time',
        cell: ({ row }) => (
            <div className="flex flex-col">
                <span className="text-foreground">
                    {formatTime(row.original.load_time)} Load
                </span>
                <span className="text-sm text-muted-foreground">
                    {formatTime(row.original.depart_time)} Depart
                </span>
            </div>
        ),
    }),

    columnHelper.accessor('total_volume', {
        header: 'Volume',
        cell: ({ getValue }) => `${getValue()} m³`,
    }),

    columnHelper.accessor('status', {
        header: 'Status',
        cell: ({ getValue }) => {
            const badge = logsheetStatusBadge[getValue()];
            return <Badge variant={badge.variant}>{badge.label}</Badge>;
        },
    }),

    columnHelper.display({
        id: 'actions',
        header: 'Actions',
        enableHiding: false,
        meta: { printHidden: true },
        cell: ({ row }) => {
            const logsheet = row.original;
            return (
                <div className="flex gap-2">
                    <Button variant="ghost" size="icon" title="Export">
                        <Printer />
                    </Button>
                    <Button variant="ghost" size="icon" title="Export">
                        <FileDown />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        title="View"
                        render={<Link href={show(logsheet.id)} />}
                    >
                        <Eye />
                    </Button>
                </div>
            );
        },
    }),
]);
