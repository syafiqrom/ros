'use client';

import { createColumnHelper } from '@tanstack/react-table';
import { Badge } from '@/components/ui/badge';

import { type DataTableFeatures } from '@/components/ui/data-table-features';

export type NewRow = {
    row: number;
    vbeln: string;
    sname: string | null;
    name: string;
    tzone: string;
    volum: string;
    pdate: string;
    addr1: string | null;
    addr2: string | null;
    desc: string | null;
};

export type SkippedRow = {
    row: number;
    vbeln: string | null;
    name: string | null;
    type: 'duplicate' | 'zone' | 'empty';
    reason: string;
};

export type Preview = {
    token: string;
    file: { name: string; rows: number; columns: number; size: number };
    counts: {
        new: number;
        duplicates: number;
        notLZone: number;
        empty: number;
    };
    newAddresses: number;
    volume: number;
    deliveryDates: string[];
    zones: Record<string, number>;
    newRows: NewRow[];
    skippedRows: SkippedRow[];
};

const mono = (value: string | null) => (
    <span className="font-mono font-semibold">{value ?? '—'}</span>
);

/* ---------- New rows ---------- */

const newHelper = createColumnHelper<DataTableFeatures, NewRow>();

export const newColumns = newHelper.columns([
    newHelper.accessor('row', { header: 'Row' }),
    newHelper.accessor('vbeln', {
        header: 'DO Number',
        cell: ({ getValue }) => mono(getValue()),
    }),
    newHelper.accessor('sname', {
        header: 'SName',
        cell: ({ getValue }) => (
            <div className="max-w-[200px] break-words whitespace-normal">
                {getValue()}
            </div>
        ),
    }),
    newHelper.accessor('name', {
        header: 'Name',
        cell: ({ getValue }) => (
            <div className="max-w-[200px] break-words whitespace-normal">
                {getValue()}
            </div>
        ),
    }),
    newHelper.accessor((r) => [r.addr1, r.addr2].filter(Boolean).join(', '), {
        id: 'address',
        header: 'Address',
        cell: ({ getValue }) => (
            <div className="max-w-[240px] break-words whitespace-normal">
                {getValue() || '—'}
            </div>
        ),
    }),
    newHelper.accessor('desc', {
        header: 'Item',
        cell: ({ getValue }) => (
            <div className="max-w-[200px] break-words whitespace-normal">
                {getValue() ?? '—'}
            </div>
        ),
    }),
    newHelper.accessor('tzone', {
        header: 'Zone',
        cell: ({ getValue }) => {
            const value = getValue();
            return value ? <Badge variant="secondary">{value}</Badge> : null;
        },
    }),
    newHelper.accessor('volum', { header: 'M3' }),
    newHelper.accessor('pdate', { header: 'P Date' }),
]);

/* ---------- Skipped rows ---------- */

const skippedHelper = createColumnHelper<DataTableFeatures, SkippedRow>();

export const skippedColumns = skippedHelper.columns([
    skippedHelper.accessor('row', { header: 'Row' }),
    skippedHelper.accessor('vbeln', {
        header: 'DO Number',
        cell: ({ getValue }) => mono(getValue()),
    }),
    skippedHelper.accessor('name', {
        header: 'Name',
        cell: ({ getValue }) => getValue() ?? '—',
    }),
    skippedHelper.accessor('type', {
        header: 'Type',
        cell: ({ getValue }) =>
            getValue() === 'duplicate' ? (
                <Badge
                    variant="outline"
                    className="border-amber-300 bg-amber-50 text-amber-700"
                >
                    Duplicate
                </Badge>
            ) : (
                <Badge
                    variant="outline"
                    className="border-red-300 bg-red-50 text-red-700"
                >
                    Error
                </Badge>
            ),
    }),
    skippedHelper.accessor('reason', {
        header: 'Reason',
        cell: ({ getValue }) => (
            <span className="text-muted-foreground">{getValue()}</span>
        ),
    }),
]);
