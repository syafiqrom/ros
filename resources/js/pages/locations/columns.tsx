'use client';

import { createColumnHelper } from '@tanstack/react-table';
import { ArrowUpDown, PhoneOff } from 'lucide-react';
import { Badge } from '@/components/reui/badge';
import { Button } from '@/components/ui/button';
import { type DataTableFeatures } from '@/components/ui/data-table-features';
import type { ComponentProps } from 'react';
import { Link } from '@inertiajs/react';
import { edit } from '@/routes/locations';

export type Location = {
    id: number;
    name: string;
    addr1: string | null;
    addr2: string | null;
    city: string | null;
    region: string | null;
    zone: string | null;
    latitude: number | null;
    longitude: number | null;
    verified_by: number | null;
    verified_at: string | null;
    contact_name: string | null;
    phone: string | null;
    phone2: string | null;
    import_id: string | null;
};
export type PinsStatus = 'verified' | 'auto_placed' | 'needs_review';

export function getPinStatus(location: Location): PinsStatus {
    if (location.latitude === null || location.longitude === null) {
        return 'needs_review';
    }
    return location.verified_at ? 'verified' : 'auto_placed';
}

export function needsContact(location: Location): boolean {
    return !location.phone && !location.phone2;
} //rule

type BadgeVariant = ComponentProps<typeof Badge>['variant'];

export const pinStatusBadge: Record<
    PinsStatus,
    { label: string; variant: BadgeVariant }
> = {
    verified: { label: 'Verified', variant: 'success-light' },
    auto_placed: { label: 'Auto-placed', variant: 'info-light' },
    needs_review: { label: 'Needs Review', variant: 'warning-light' },
};

export const PIN_STATUSES: PinsStatus[] = [
    'needs_review',
    'auto_placed',
    'verified',
];

const columnHelper = createColumnHelper<DataTableFeatures, Location>();

export const getColumns = (importId: string | null) =>
    columnHelper.columns([
        columnHelper.accessor('name', {
            header: ({ column }) => (
                <Button
                    variant="ghost"
                    onClick={() =>
                        column.toggleSorting(column.getIsSorted() === 'asc')
                    }
                >
                    Name
                    <ArrowUpDown className="ml-2 h-4 w-4" />
                </Button>
            ),
            cell: ({ row }) => (
                <Link
                    href={edit(
                        row.original.id,
                        importId ? { query: { import: importId } } : undefined,
                    )}
                    className="font-medium hover:underline"
                >
                    {row.original.name}
                </Link>
            ),
        }),
        columnHelper.display({
            id: 'address',
            header: 'Address',
            cell: ({ row }) => (
                <div className="flex max-w-[280px] flex-col whitespace-normal">
                    <span>{row.original.addr1}</span>
                    <span className="text-sm text-muted-foreground">
                        {[row.original.addr2, row.original.city]
                            .filter(Boolean)
                            .join(', ')}
                    </span>
                </div>
            ),
        }),
        columnHelper.display({
            id: 'contact',
            header: 'Contact',
            cell: ({ row }) => {
                const location = row.original;

                if (needsContact(location)) {
                    return (
                        <Badge variant="outline">
                            <PhoneOff className="mr-1 h-3 w-3" />
                            Needs contact
                        </Badge>
                    );
                }

                return (
                    <div className="flex flex-col">
                        {location.contact_name && (
                            <span>{location.contact_name}</span>
                        )}
                        <span className="text-sm text-muted-foreground">
                            {location.phone ?? location.phone2}
                        </span>
                    </div>
                );
            },
        }),
        columnHelper.accessor('zone', {
            header: 'Zone',
            cell: ({ getValue }) => {
                const value = getValue();
                return value ? (
                    <Badge variant="secondary">{value}</Badge>
                ) : null;
            },
        }),
        columnHelper.display({
            id: 'pin',
            header: 'Pin',
            cell: ({ row }) => {
                const { label, variant } =
                    pinStatusBadge[getPinStatus(row.original)];
                return <Badge variant={variant}>{label}</Badge>;
            },
        }),
    ]);
