'use client';

import { createColumnHelper } from '@tanstack/react-table';
import { ArrowUpDown, PhoneOff, Pencil } from 'lucide-react';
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
export type PinsStatus = 'verified' | 'needs_review';

// only a person can verify a pin; anything else still needs review
export function getPinStatus(location: Location): PinsStatus {
    return location.verified_at ? 'verified' : 'needs_review';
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
    needs_review: { label: 'Needs Review', variant: 'warning-light' },
};

export const PIN_STATUSES: PinsStatus[] = ['needs_review', 'verified'];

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
                    className="block max-w-xs whitespace-normal break-words font-medium hover:underline"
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
                        <Badge
                            variant="outline"
                            className="h-auto gap-1.5 rounded-md py-1"
                        >
                            <PhoneOff className="h-3 w-3" />
                            <span className="flex flex-col items-start leading-tight">
                                <span>Needs</span>
                                <span>Contact</span>
                            </span>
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

                return (
                    <Badge variant={variant} className="h-auto rounded-md py-1">
                        <span className="flex flex-col items-center leading-tight">
                            {label.split(' ').map((word) => (
                                <span key={word}>{word}</span>
                            ))}
                        </span>
                    </Badge>
                );
            },
        }),
        columnHelper.display({
            id: 'actions',
            header: 'Actions',
            enableHiding: false,
            cell: ({ row }) => {
                const location = row.original;
                return (
                    <div>
                        <Button variant="ghost" size="icon">
                            <Link href={edit(location.id)}>
                                <Pencil className="h-4 w-4" />
                            </Link>
                        </Button>
                    </div>
                );
            },
        }),
    ]);
