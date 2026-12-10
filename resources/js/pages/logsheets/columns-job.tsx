'use client';

import { show } from '@/routes/joborders';
import { createColumnHelper } from '@tanstack/react-table';
import type { ComponentProps } from 'react';
import { Badge } from '@/components/reui/badge';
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
    vbeln: string;
    volume: string | null;
    created_at: string;
    order?: {
        id: number;
        vbeln: string;
        name: string;
        addr1: string;
        addr2: string;
        city: string;
        tzone: string;
    } | null;
    start_time: string | null;
    end_time: string | null;
    drive_duration: number | null;
    status: 'pending' | 'delivered' | 'failed' | 'cancelled';
    failed_reason_id: number | null;
    failed_reason?: { id: number; label: string; is_other: boolean } | null;
    other_reason: string | null;
};

export const jobStatusBadge: Record<
    JobOrder['status'],
    { label: string; variant: ComponentProps<typeof Badge>['variant'] }
> = {
    pending: { label: 'Pending', variant: 'outline' },
    delivered: { label: 'Delivered', variant: 'success-light' },
    failed: { label: 'Failed', variant: 'destructive-light' },
    cancelled: { label: 'Cancelled', variant: 'secondary' },
};

export function formatTime(time: string | null): string {
    return time ? time.slice(0, 5) : '—';
}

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
                    {row.original.order?.addr2 || row.original.order?.addr1}
                </span>
            </div>
        ),
    }),

    columnHelper.accessor('volume', {
        header: 'Volume (m³)',
        cell: ({ getValue }) => Number(getValue() ?? 0).toFixed(1),
    }),

    columnHelper.accessor('status', {
        header: 'Status',
        cell: ({ getValue }) => {
            const { label, variant } = jobStatusBadge[getValue()];
            return <Badge variant={variant}>{label}</Badge>;
        },
    }),

    columnHelper.accessor('start_time', {
        header: 'Started',
        cell: ({ getValue }) => formatTime(getValue()),
    }),
    columnHelper.accessor('end_time', {
        header: 'Finished',
        cell: ({ getValue }) => formatTime(getValue()),
    }),

    columnHelper.display({
        id: 'actions',
        header: 'Actions',
        enableHiding: false,
        cell: ({ row }) => {
            const joborder = row.original;
            return (
                <div>
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label="View job order"
                        render={<Link href={show(joborder.id)} />}
                    >
                        <Eye />
                    </Button>
                </div>
            );
        },
    }),
]);
