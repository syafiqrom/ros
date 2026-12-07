'use client';

import { createColumnHelper } from '@tanstack/react-table';
import { Badge } from '@/components/ui/badge';
import { Eye } from 'lucide-react';
import { Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { formatDuration, formatTime } from '@/lib/format';

import { type DataTableFeatures } from '@/components/ui/data-table-features';

export type JobOrder = {
    id: number;
    logsheet_id: number | null;
    logsheet?: {
        id: number;
        code: string;
        zone: string;
        batch: string | null;
        delivery_date: string | null;
        vehicle?: { id: number; plate_number: string } | null;
    } | null;
    order_id: number | null;
    order?: { id: number; vbeln: string; name: string; addr2: string } | null;
    start_time: string | null;
    end_time: string | null;
    drive_duration: number | null;
    unload_duration: number | null;
    status: 'pending' | 'delivered' | 'failed' | 'cancelled';
    reason: string | null;
};

const columnHelper = createColumnHelper<DataTableFeatures, JobOrder>();

export const columns = columnHelper.columns([
    columnHelper.accessor((row) => row.order?.vbeln, {
        id: 'vbeln',
        header: 'DO number',
        cell: ({ row }) => row.original.order?.vbeln,
    }),

    columnHelper.accessor((row) => row.order?.name, {
        id: 'order',
        header: 'Customer',
        cell: ({ row }) => (
            <div className="flex flex-col">
                <span className="font-semibold">
                    {row.original.order?.name}
                </span>
                <span className="text-sm text-muted-foreground">
                    {row.original.order?.addr2}
                </span>
            </div>
        ),
    }),

    columnHelper.accessor((row) => row.logsheet?.code, {
        id: 'logsheet',
        header: 'Logsheet',
        cell: ({ row }) => (
            <div className="flex flex-col">
                <span className="font-semibold">
                    {row.original.logsheet?.code}
                </span>
                <span className="text-sm text-muted-foreground capitalize">
                    {row.original.logsheet?.delivery_date} .{' '}
                    {row.original.logsheet?.batch}
                </span>
            </div>
        ),
    }),

    columnHelper.accessor((row) => row.logsheet?.vehicle?.plate_number, {
        id: 'vehicle',
        header: 'Truck',
        cell: ({ row }) => (
            <div className="flex flex-col">
                <span className="font-semibold">
                    {row.original.logsheet?.vehicle?.plate_number}
                </span>
                <span className="text-sm text-muted-foreground">
                    On the road
                </span>
            </div>
        ),
    }),

    columnHelper.accessor((row) => row.logsheet?.zone, {
        id: 'zone',
        header: 'Zone',
        cell: ({ row }) => row.original.logsheet?.zone,
    }),

    columnHelper.accessor('status', {
        header: 'Status',
        cell: ({ getValue }) => {
            const value = getValue();
            return value ? (
                <Badge variant="secondary" className="capitalize">
                    {value}
                </Badge>
            ) : null;
        },
    }),

    columnHelper.accessor('start_time', {
        header: 'Start Time',
        cell: ({ row }) => formatTime(row.original.start_time),
    }),
    columnHelper.accessor('end_time', {
        header: 'End Time',
        cell: ({ row }) => formatTime(row.original.end_time),
    }),
    columnHelper.accessor('drive_duration', {
        header: 'Drive Time',
        cell: ({ row }) => formatDuration(row.original.drive_duration),
    }),
    columnHelper.accessor('unload_duration', {
        header: 'Unload Time',
        cell: ({ row }) => formatDuration(row.original.unload_duration),
    }),

    columnHelper.display({
        id: 'actions',
        header: 'Actions',
        enableHiding: false,
        cell: ({ row }) => {
            const joborder = row.original;
            return (
                <div>
                    <Button variant="ghost" size="icon">
                        {/* <Link href={show(joborder.id)}> */}
                        <Link href={`/joborders/${joborder.id}`}>
                            <Eye className="h-4 w-4" />
                        </Link>
                    </Button>
                </div>
            );
        },
    }),
]);
