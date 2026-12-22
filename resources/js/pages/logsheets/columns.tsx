'use client';

import { createColumnHelper } from '@tanstack/react-table';
import type { ComponentProps } from 'react';
import { Badge } from '@/components/reui/badge';
import { EllipsisVertical, Plus } from 'lucide-react';
import { Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { formatDate, formatTime } from '@/lib/format';
import { Progress } from '@/components/ui/progress';
import { assign, edit } from '@/routes/logsheets';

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
    columnHelper.accessor(
        (row) => `${row.code} ${formatDate(row.delivery_date)} ${row.batch}`,
        {
            id: 'logsheet',
            header: 'Logsheet',
            cell: ({ row }) => (
                <div className="flex flex-col">
                    <span className="font-semibold">{row.original.code}</span>
                    <span className="text-sm text-muted-foreground capitalize">
                        {formatDate(row.original.delivery_date)} ·{' '}
                        {row.original.batch}
                    </span>
                </div>
            ),
        },
    ),

    columnHelper.accessor((row) => row.vehicle?.plate_number, {
        id: 'vehicle',
        header: 'Truck',
        cell: ({ row }) => (
            <div className="flex flex-col">
                <span className="font-semibold">
                    {row.original.vehicle?.plate_number}
                </span>
                {/* TODO: add vehicle status */}
                <span className="text-sm text-muted-foreground">
                    On the road
                </span>
            </div>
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

    columnHelper.display({
        id: 'jobs',
        header: 'Jobs',
        cell: ({ row }) => {
            const { jobs_done_count, job_orders_count } = row.original;
            return (
                <Badge variant="secondary">
                    {jobs_done_count} / {job_orders_count}
                </Badge>
            );
        },
    }),

    columnHelper.display({
        id: 'volume',
        header: 'Volume (m³)',
        cell: ({ row }) => {
            const used = Number(row.original.total_volume ?? 0);
            const capacity = Number(
                row.original.vehicle?.capacity_cubic_meter ?? 0,
            );
            const percent =
                capacity > 0
                    ? Math.min(100, Math.round((used / capacity) * 100))
                    : 0;

            return (
                <div className="flex min-w-32 flex-col gap-1">
                    <span className="text-sm">
                        {used.toFixed(2)} / {capacity || '–'} m³
                    </span>
                    <Progress value={percent} className="w-full max-w-sm" />
                </div>
            );
        },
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
        cell: ({ row }) => {
            const logsheet = row.original;
            return (
                <div className="flex items-center gap-2">
                    {(logsheet.status === 'draft' ||
                        logsheet.status === 'ready') && (
                        <>
                            <Button
                                variant="outline"
                                size="sm"
                                render={<Link href={assign(logsheet.id)} />}
                            >
                                <Plus />
                                Add order
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                title="Edit logsheet"
                                aria-label="Edit logsheet"
                                render={<Link href={edit(logsheet.id)} />}
                            >
                                <EllipsisVertical />
                            </Button>
                        </>
                    )}
                </div>
            );
        },
    }),
]);
