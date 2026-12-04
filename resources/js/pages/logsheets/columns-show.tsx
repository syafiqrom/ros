'use client';

import { createColumnHelper } from '@tanstack/react-table';
import { Badge } from '@/components/ui/badge';
import { Eye } from 'lucide-react';
import { Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';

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
    status: 'pending' | 'completed' | 'failed' | 'cancelled';
    reason: string | null;
};

const columnHelper = createColumnHelper<DataTableFeatures, JobOrder>();

export const columns = columnHelper.columns([
    columnHelper.accessor((row) => row.order?.vbeln, {
        id: 'vbeln',
        header: 'DO number',
        cell: ({ row }) => (
            row.original.order?.vbeln
        )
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

    columnHelper.accessor('start_time', { header: 'Start Time' }),
    columnHelper.accessor('end_time', { header: 'End Time' }),
    columnHelper.accessor('drive_duration', { header: 'Drive Time' }),
    columnHelper.accessor('unload_duration', { header: 'Unload Time' }),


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
