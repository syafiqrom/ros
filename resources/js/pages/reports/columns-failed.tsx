import { Link } from '@inertiajs/react';
import { createColumnHelper } from '@tanstack/react-table';
import { type DataTableFeatures } from '@/components/ui/data-table-features';
import { formatDate } from '@/lib/format';
import { show } from '@/routes/joborders';
import type { FailedJobRow } from './types';

const columnHelper = createColumnHelper<DataTableFeatures, FailedJobRow>();

export const failedColumns = columnHelper.columns([
    columnHelper.accessor('vbeln', {
        header: 'DO No.',
        cell: ({ row, getValue }) => (
            <Link
                href={show(row.original.id)}
                className="font-mono hover:underline"
            >
                {getValue()}
            </Link>
        ),
    }),
    columnHelper.accessor('customer', {
        header: 'Customer',
        cell: ({ getValue }) => getValue() ?? '-',
    }),
    columnHelper.accessor('date', {
        header: 'Date',
        cell: ({ getValue }) => formatDate(getValue()),
    }),
    columnHelper.accessor('reason', {
        header: 'Reason',
    }),
    columnHelper.accessor('truck', {
        header: 'Truck',
    }),
]);
