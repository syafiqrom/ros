'use client';

import { createColumnHelper } from '@tanstack/react-table';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';

import { type DataTableFeatures } from '@/components/ui/data-table-features';

export type Order = {
    id: number;
    vbeln: string;
    pdate: string;
    name: string;
    addr1: string;
    addr2: string;
    city: string;
    region: string;
    tzone: string;
    volum: string;
    status: string;
};

const columnHelper = createColumnHelper<DataTableFeatures, Order>();

export const columns = columnHelper.columns([
    columnHelper.display({
        id: 'select',
        header: ({ table }) => (
            <Checkbox
                checked={table.getIsAllPageRowsSelected()}
                indeterminate={
                    table.getIsSomePageRowsSelected() &&
                    !table.getIsAllPageRowsSelected()
                }
                onCheckedChange={(value) =>
                    table.toggleAllPageRowsSelected(!!value)
                }
                aria-label="Select all"
            />
        ),
        cell: ({ row }) => (
            <Checkbox
                checked={row.getIsSelected()}
                onCheckedChange={(value) => row.toggleSelected(!!value)}
                aria-label="Select row"
            />
        ),
        enableSorting: false,
        enableHiding: false,
    }),
    columnHelper.accessor('vbeln', {
        header: 'DO Number',
    }),
    // columnHelper.accessor('pdate', { header: 'P Date' }),
    columnHelper.accessor('name', {
        header: 'Name',
        cell: ({ getValue }) => (
            <div className="max-w-[200px] break-words whitespace-normal">
                {getValue()}
            </div>
        ),
    }),

    columnHelper.display({
        id: 'address',
        header: 'Address',
        cell: ({ row }) => (
            <div className="flex flex-col">
                <span className="text-foreground">{row.original.addr1}</span>
                <span className="text-sm text-muted-foreground">
                    {row.original.addr2}
                </span>
            </div>
        ),
    }),
    columnHelper.accessor('city', {
        header: 'City',
        cell: ({ getValue }) => (
            <div className="max-w-[150px] break-words whitespace-normal">
                {getValue()}
            </div>
        ),
    }),

    columnHelper.accessor('tzone', {
        header: 'Zone',
        cell: ({ getValue }) => {
            const value = getValue();
            return value ? <Badge variant="secondary">{value}</Badge> : null;
        },
    }),

    {
        accessorKey: 'volum',
        header: () => <div className="text-right">Volume (m³)</div>,
        cell: ({ row }) => (
            <div className="text-right tabular-nums">
                {Number(row.original.volum ?? 0).toFixed(3)}
            </div>
        ),
    },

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

    columnHelper.display({
        id: 'logsheet',
        header: 'Log Sheet',
        cell: ({ row }) => {
            const order = row.original;

            return order.status === 'assigned' ? (
                <Button
                    variant="ghost"
                    onClick={() => {
                        // TODO: Add logsheet number
                        console.log('Logsheet order:', order);
                    }}
                >
                    {/* TODO: Add logsheet number */}
                    DT0013470
                </Button>
            ) : (
                <span className="text-muted-foreground">-</span>
            );
        },
    }),
]);
