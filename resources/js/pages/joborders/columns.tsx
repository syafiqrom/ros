import { Link } from '@inertiajs/react';
import { createColumnHelper } from '@tanstack/react-table';
import { Eye } from 'lucide-react';
import { Badge } from '@/components/reui/badge';
import { Button } from '@/components/ui/button';
import { type DataTableFeatures } from '@/components/ui/data-table-features';
import { formatDate, formatTime } from '@/lib/format';
import { jobStatusBadge, type JobOrder } from '@/pages/logsheets/columns-job';
import { show } from '@/routes/joborders';
import { show as showLogsheet } from '@/routes/logsheets';

export type { JobOrder };

const columnHelper = createColumnHelper<DataTableFeatures, JobOrder>();

export const columns = columnHelper.columns([
    columnHelper.accessor('vbeln', {
        header: 'DO number',
        cell: ({ getValue }) => <span className="font-mono">{getValue()}</span>,
    }),

    columnHelper.accessor((row) => row.order?.name, {
        id: 'customer',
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

    columnHelper.accessor((row) => row.logsheet?.code, {
        id: 'logsheet',
        header: 'Logsheet',
        cell: ({ row }) => {
            const logsheet = row.original.logsheet;
            if (!logsheet) return '—';

            return (
                <div className="flex flex-col">
                    <Link
                        href={showLogsheet(logsheet.id)}
                        className="font-semibold hover:underline"
                    >
                        {logsheet.code}
                    </Link>
                    <span className="text-sm text-muted-foreground capitalize">
                        {formatDate(logsheet.delivery_date)} · {logsheet.batch}
                    </span>
                </div>
            );
        },
    }),

    columnHelper.accessor((row) => row.logsheet?.vehicle?.plate_number, {
        id: 'truck',
        header: 'Truck',
        cell: ({ getValue }) => getValue() ?? '—',
    }),

    columnHelper.accessor((row) => row.logsheet?.zone, {
        id: 'zone',
        header: 'Zone',
        cell: ({ getValue }) => {
            const zone = getValue();
            return zone ? <Badge variant="outline">{zone}</Badge> : '—';
        },
    }),

    columnHelper.accessor('status', {
        header: 'Status',
        cell: ({ getValue }) => {
            const badge = jobStatusBadge[getValue()];
            return <Badge variant={badge.variant}>{badge.label}</Badge>;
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
        cell: ({ row }) => (
            <Button
                variant="ghost"
                size="icon"
                render={
                    <Link
                        href={show(row.original.id, {
                            query: { from: 'jobs' },
                        })}
                    />
                }
            >
                <Eye />
            </Button>
        ),
    }),
]);
