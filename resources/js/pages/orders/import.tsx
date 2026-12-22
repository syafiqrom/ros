import * as React from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeft,
    Check,
    CheckCircle2,
    ClipboardList,
    Download,
    FileSpreadsheet,
    Info,
    MapPin,
    TriangleAlert,
    Upload,
    Ban,
} from 'lucide-react';
import { index as orderRoute, store } from '@/routes/orders';
import { index as locationsIndex } from '@/routes/locations';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { newColumns, skippedColumns, type Preview } from './columns-import';

type ImportStatus = {
    status: 'queued' | 'processing' | 'done' | 'failed' | 'unknown';
    total: number | null;
    processed: number;
};

type TabKey = 'new' | 'duplicate' | 'zone' | 'empty';

const REQUIRED = [
    'vbeln',
    'pdate',
    'name',
    'addr1',
    'addr2',
    'city',
    'region',
    'tzone',
    'volum',
];
const IMPORT_URL = '/orders/import';
const statusUrl = (id: string) => `${IMPORT_URL}/${id}/status`;

const formatSize = (b: number) =>
    b < 1024
        ? `${b} B`
        : b < 1048576
          ? `${Math.round(b / 1024)} KB`
          : `${(b / 1048576).toFixed(2)} MB`;

const busyGuard = (importing: boolean, starting: boolean) =>
    importing || starting;

ImportOrderPage.layout = {
    breadcrumbs: [
        { title: 'Orders', href: orderRoute() },
        { title: 'Import Orders', href: IMPORT_URL },
    ],
    title: 'Import Orders',
};

function Stepper({ step }: { step: 1 | 2 | 3 }) {
    const items = ['Upload file', 'Review', 'Done'];
    return (
        <div className="flex items-center gap-3">
            {items.map((label, i) => {
                const n = i + 1;
                const complete = step > n || (step === 3 && n === 3);
                const active = step === n && !complete;
                return (
                    <React.Fragment key={label}>
                        <div className="flex items-center gap-2">
                            <span
                                className={cn(
                                    'flex size-7 items-center justify-center rounded-full border text-xs',
                                    complete &&
                                        'border-primary bg-primary text-primary-foreground',
                                    active && 'border-primary',
                                    !complete &&
                                        !active &&
                                        'text-muted-foreground',
                                )}
                            >
                                {complete ? <Check className="size-4" /> : n}
                            </span>
                            <span
                                className={cn(
                                    'text-sm',
                                    !active &&
                                        !complete &&
                                        'text-muted-foreground',
                                )}
                            >
                                {label}
                            </span>
                        </div>
                        {n < 3 && <div className="h-px w-12 bg-border" />}
                    </React.Fragment>
                );
            })}
        </div>
    );
}

function Stat({
    icon,
    tone,
    value,
    label,
    hint,
}: {
    icon: React.ReactNode;
    tone: string;
    value: number;
    label: string;
    hint: string;
}) {
    return (
        <div className="flex gap-3 rounded-xl border p-4">
            <div
                className={cn(
                    'flex size-9 shrink-0 items-center justify-center rounded-lg',
                    tone,
                )}
            >
                {icon}
            </div>
            <div>
                <div className="text-2xl leading-none font-semibold">
                    {value}
                </div>
                <div className="mt-1 font-medium">{label}</div>
                <div className="text-sm text-muted-foreground">{hint}</div>
            </div>
        </div>
    );
}

export default function ImportOrderPage({
    preview,
}: {
    preview: Preview | null;
}) {
    const authName = (usePage().props as any).auth?.user?.name as
        | string
        | undefined;
    const inputRef = React.useRef<HTMLInputElement>(null);

    const [dragging, setDragging] = React.useState(false);
    const [tab, setTab] = React.useState<TabKey>('new');
    const [importId, setImportId] = React.useState<string | null>(null);
    // kept after the import finishes, for the "Review locations" link
    const [doneImportId, setDoneImportId] = React.useState<string | null>(null);
    const [status, setStatus] = React.useState<ImportStatus | null>(null);
    const [starting, setStarting] = React.useState(false);
    const [finishedAt, setFinishedAt] = React.useState<Date | null>(null);

    const upload = useForm<{ file: File | null }>({ file: null });
    const file = upload.data.file;

    const importing = importId !== null;
    const busy = busyGuard(importing, starting);
    const done = status?.status === 'done';
    const step: 1 | 2 | 3 = done ? 3 : preview ? 2 : 1;

    /* ---------- step 1 ---------- */
    function pick(f: File | null) {
        upload.clearErrors();
        upload.setData('file', f);
        if (inputRef.current && !f) inputRef.current.value = '';
    }

    function continueToReview() {
        if (!file) return;
        upload.post(`${IMPORT_URL}/preview`, { forceFormData: true });
    }

    /* ---------- step 2 ---------- */
    function startImport() {
        if (!preview) return;
        setStatus(null);
        setStarting(true);
        router.post(
            store().url,
            { token: preview.token },
            {
                preserveScroll: true,
                onSuccess: (page) => {
                    const id = (page.props as any).flash?.import_id;
                    if (id) setImportId(id);
                },
                onFinish: () => setStarting(false),
            },
        );
    }

    // polling: stays on the page, step 3 is derived from status === 'done'
    React.useEffect(() => {
        if (!importId) return;
        const startedAt = Date.now();

        const timer = setInterval(async () => {
            if (Date.now() - startedAt > 5 * 60 * 1000) {
                clearInterval(timer);
                setStatus({ status: 'failed', total: null, processed: 0 });
                setImportId(null);
                return;
            }
            try {
                const res = await fetch(statusUrl(importId), {
                    headers: { Accept: 'application/json' },
                });
                const next: ImportStatus = await res.json();
                setStatus(next);

                if (next.status === 'unknown') {
                    clearInterval(timer);
                    setStatus({ ...next, status: 'failed' });
                    setImportId(null);
                } else if (next.status === 'done') {
                    clearInterval(timer);
                    setFinishedAt(new Date());
                    setDoneImportId(importId);
                    setImportId(null);
                } else if (next.status === 'failed') {
                    clearInterval(timer);
                    setImportId(null);
                }
            } catch {
                /* retry next tick */
            }
        }, 1000);

        return () => clearInterval(timer);
    }, [importId]);

    const percent = status?.total
        ? Math.min(100, Math.round((status.processed / status.total) * 100))
        : null;

    const skippedCount = preview
        ? preview.counts.duplicates +
          preview.counts.notLZone +
          preview.counts.empty
        : 0;

    const skippedByType = React.useMemo(() => {
        const rows = preview?.skippedRows ?? [];
        return {
            duplicate: rows.filter((r) => r.type === 'duplicate'),
            zone: rows.filter((r) => r.type === 'zone'),
            empty: rows.filter((r) => r.type === 'empty'),
        };
    }, [preview]);

    const skippedUrl = preview ? `${IMPORT_URL}/${preview.token}/skipped` : '#';

    return (
        <>
            <Head title="Import Orders" />
            <div className="flex flex-1 flex-col gap-4 p-4">
                <div className="flex items-start gap-3">
                    <Button
                        variant="outline"
                        size="icon"
                        disabled={importing}
                        onClick={() => router.visit(orderRoute().url)}
                    >
                        <ArrowLeft />
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold">Import Orders</h1>
                        <p className="text-muted-foreground">
                            {step === 1 &&
                                'Upload the Excel file of delivery orders (DOs). Duplicate DO numbers are skipped automatically.'}
                            {step === 2 &&
                                'Check the rows before importing. Skipped rows will not be added.'}
                            {step === 3 &&
                                'Upload the Excel or CSV file of delivery orders (DOs).'}
                        </p>
                    </div>
                </div>

                <div className="w-full rounded-2xl border">
                    <div className="flex flex-col gap-5 p-6">
                        <Stepper step={step} />

                        {/* ================= STEP 1 ================= */}
                        {step === 1 && (
                            <>
                                <input
                                    ref={inputRef}
                                    type="file"
                                    accept=".xlsx,.xls,.csv,.txt"
                                    className="hidden"
                                    onChange={(e) =>
                                        pick(e.target.files?.[0] ?? null)
                                    }
                                />
                                <div
                                    onDragOver={(e) => {
                                        e.preventDefault();
                                        setDragging(true);
                                    }}
                                    onDragLeave={() => setDragging(false)}
                                    onDrop={(e) => {
                                        e.preventDefault();
                                        setDragging(false);
                                        pick(e.dataTransfer.files?.[0] ?? null);
                                    }}
                                    className={cn(
                                        'flex min-h-60 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed bg-muted/40 p-6 text-center',
                                        dragging && 'border-primary bg-muted',
                                    )}
                                >
                                    <div className="flex size-12 items-center justify-center rounded-full bg-background">
                                        <FileSpreadsheet className="size-6" />
                                    </div>
                                    {file ? (
                                        <>
                                            <div className="font-medium">
                                                {file.name}
                                            </div>
                                            <div className="text-sm text-muted-foreground">
                                                {formatSize(file.size)}
                                            </div>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => pick(null)}
                                            >
                                                Remove
                                            </Button>
                                        </>
                                    ) : (
                                        <>
                                            <div className="font-medium">
                                                Drag &amp; drop your Excel file
                                                here
                                            </div>
                                            <div className="text-sm text-muted-foreground">
                                                .xlsx or .xls, up to 10 MB
                                            </div>
                                            <Button
                                                variant="outline"
                                                onClick={() =>
                                                    inputRef.current?.click()
                                                }
                                            >
                                                Browse files
                                            </Button>
                                        </>
                                    )}
                                </div>

                                {upload.errors.file && (
                                    <p className="flex items-center gap-2 text-sm text-destructive">
                                        <AlertCircle className="size-4" />
                                        {upload.errors.file}
                                    </p>
                                )}

                                <div className="rounded-xl border p-4">
                                    <div className="mb-2 flex items-center gap-2 font-medium">
                                        <Info className="size-4" /> Required
                                        columns
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {REQUIRED.map((c) => (
                                            <code
                                                key={c}
                                                className="rounded bg-muted px-2 py-1 text-sm"
                                            >
                                                {c}
                                            </code>
                                        ))}
                                    </div>
                                    <p className="mt-2 text-sm text-muted-foreground">
                                        vbeln = DO number · tzone = zone code
                                        L01–L13 · volum = volume in m³
                                    </p>
                                </div>
                            </>
                        )}

                        {/* ================= STEP 2 ================= */}
                        {step === 2 && preview && (
                            <>
                                <div className="flex items-center gap-3 rounded-xl border bg-muted/40 p-3">
                                    <div className="flex size-10 items-center justify-center rounded-lg bg-emerald-500 text-white">
                                        <FileSpreadsheet className="size-5" />
                                    </div>
                                    <div className="flex-1">
                                        <div className="font-medium">
                                            {preview.file.name}
                                        </div>
                                        <div className="text-sm text-muted-foreground">
                                            {preview.file.rows} rows ·{' '}
                                            {preview.file.columns} columns ·{' '}
                                            {formatSize(preview.file.size)}
                                        </div>
                                    </div>
                                    <Button
                                        variant="ghost"
                                        disabled={busy}
                                        onClick={() => router.visit(IMPORT_URL)}
                                    >
                                        Replace
                                    </Button>
                                </div>

                                {preview.newAddresses > 0 && (
                                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800">
                                        <div className="flex items-center gap-2 font-medium">
                                            <MapPin className="size-4" />
                                            {preview.newAddresses} orders have
                                            new addresses
                                        </div>
                                        <p className="mt-1 text-sm">
                                            Their pins will be placed from the
                                            address. After import, check them on
                                            Locations → Needs review.
                                        </p>
                                    </div>
                                )}

                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                    <Stat
                                        icon={
                                            <CheckCircle2 className="size-5" />
                                        }
                                        tone="bg-emerald-50 text-emerald-700"
                                        value={preview.counts.new}
                                        label="New orders"
                                        hint="Will be imported"
                                    />
                                    <Stat
                                        icon={
                                            <AlertCircle className="size-5" />
                                        }
                                        tone="bg-amber-50 text-amber-700"
                                        value={preview.counts.duplicates}
                                        label="Duplicates"
                                        hint="DO no. exists · skipped"
                                    />
                                    <Stat
                                        icon={<Ban className="size-5" />}
                                        tone="bg-muted text-muted-foreground"
                                        value={preview.counts.notLZone}
                                        label="Not L zone"
                                        hint="Other zones · skipped"
                                    />
                                    <Stat
                                        icon={
                                            <TriangleAlert className="size-5" />
                                        }
                                        tone="bg-red-50 text-red-700"
                                        value={preview.counts.empty}
                                        label="Empty field"
                                        hint="Missing data · skipped"
                                    />
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <Tabs
                                        value={tab}
                                        onValueChange={(v) =>
                                            setTab(v as TabKey)
                                        }
                                    >
                                        <TabsList>
                                            <TabsTrigger value="new">
                                                New
                                                <span className="ml-1.5 text-muted-foreground">
                                                    {preview.counts.new}
                                                </span>
                                            </TabsTrigger>
                                            <TabsTrigger value="duplicate">
                                                Duplicate
                                                <span className="ml-1.5 text-muted-foreground">
                                                    {preview.counts.duplicates}
                                                </span>
                                            </TabsTrigger>
                                            <TabsTrigger value="zone">
                                                Not L Zone
                                                <span className="ml-1.5 text-muted-foreground">
                                                    {preview.counts.notLZone}
                                                </span>
                                            </TabsTrigger>
                                            <TabsTrigger value="empty">
                                                Empty Field
                                                <span className="ml-1.5 text-muted-foreground">
                                                    {preview.counts.empty}
                                                </span>
                                            </TabsTrigger>
                                        </TabsList>
                                    </Tabs>
                                    <span className="text-sm text-muted-foreground">
                                        Delivery dates in file:{' '}
                                        {preview.deliveryDates.join(', ')}
                                    </span>
                                </div>

                                {tab === 'new' ? (
                                    <DataTable
                                        key="new"
                                        columns={newColumns}
                                        data={preview.newRows}
                                    />
                                ) : (
                                    <DataTable
                                        key={tab}
                                        columns={skippedColumns}
                                        data={skippedByType[tab]}
                                    />
                                )}

                                {status?.status === 'failed' && (
                                    <p className="flex items-center gap-2 text-sm text-destructive">
                                        <AlertCircle className="size-4" />
                                        Import failed. Check the file and try
                                        again.
                                    </p>
                                )}
                            </>
                        )}

                        {/* ================= STEP 3 ================= */}
                        {step === 3 && preview && (
                            <>
                                <div className="flex items-center gap-4 rounded-xl bg-emerald-50 p-5">
                                    <div className="flex size-14 items-center justify-center rounded-full bg-emerald-500 text-white">
                                        <CheckCircle2 className="size-7" />
                                    </div>
                                    <div className="text-emerald-800">
                                        <div className="text-2xl font-semibold">
                                            {preview.counts.new} orders imported
                                        </div>
                                        <div>
                                            {preview.file.name} · delivery date{' '}
                                            {preview.deliveryDates.join(', ')} ·{' '}
                                            {preview.volume} m³ total
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <div className="mb-2 font-medium">
                                        New unassigned orders by zone
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {Object.entries(preview.zones).map(
                                            ([zone, n]) => (
                                                <div
                                                    key={zone}
                                                    className="flex items-center gap-2 rounded-lg border px-2 py-1.5"
                                                >
                                                    <code className="rounded bg-muted px-1.5 text-sm">
                                                        {zone}
                                                    </code>
                                                    <span className="font-semibold">
                                                        {n}
                                                    </span>
                                                </div>
                                            ),
                                        )}
                                    </div>
                                </div>

                                {skippedCount > 0 && (
                                    <div className="flex items-center justify-between rounded-xl border p-4">
                                        <div className="flex items-center gap-3">
                                            <AlertCircle className="size-5 text-amber-700" />
                                            <div>
                                                <div className="font-medium">
                                                    {skippedCount} rows skipped
                                                </div>
                                                <div className="text-sm text-muted-foreground">
                                                    {preview.counts.duplicates}{' '}
                                                    duplicate DO numbers ·{' '}
                                                    {preview.counts.notLZone}{' '}
                                                    not L zone ·{' '}
                                                    {preview.counts.empty} empty
                                                    fields
                                                </div>
                                            </div>
                                        </div>
                                        <Button
                                            variant="ghost"
                                            nativeButton={false}
                                            render={<a href={skippedUrl} />}
                                        >
                                            <Download /> Download skipped
                                        </Button>
                                    </div>
                                )}

                                {preview.newAddresses > 0 && (
                                    <div className="flex items-center justify-between rounded-xl border p-4">
                                        <div className="flex items-center gap-3">
                                            <MapPin className="size-5 text-amber-700" />
                                            <div>
                                                <div className="font-medium text-amber-700">
                                                    {preview.newAddresses} new
                                                    locations need review
                                                </div>
                                                <div className="text-sm text-muted-foreground">
                                                    Pins were placed from the
                                                    address. Review them before
                                                    planning.
                                                </div>
                                            </div>
                                        </div>
                                        <Button
                                            variant="outline"
                                            onClick={() =>
                                                router.visit(
                                                    locationsIndex(
                                                        doneImportId
                                                            ? {
                                                                  query: {
                                                                      import: doneImportId,
                                                                  },
                                                              }
                                                            : undefined,
                                                    ).url,
                                                )
                                            }
                                        >
                                            <MapPin /> Review locations
                                        </Button>
                                    </div>
                                )}
                            </>
                        )}
                    </div>

                    {/* ================= FOOTER ================= */}
                    <div className="flex items-center justify-between border-t px-6 py-4">
                        {step === 1 && (
                            <>
                                <Button
                                    variant="ghost"
                                    nativeButton={false}
                                    render={
                                        <a href={`${IMPORT_URL}/template`} />
                                    }
                                >
                                    <Download /> Download template
                                </Button>
                                <div className="flex gap-2">
                                    <Button
                                        variant="outline"
                                        onClick={() =>
                                            router.visit(orderRoute().url)
                                        }
                                    >
                                        Cancel
                                    </Button>
                                    <Button
                                        disabled={!file || upload.processing}
                                        onClick={continueToReview}
                                    >
                                        {upload.processing
                                            ? 'Reading file…'
                                            : 'Continue'}
                                    </Button>
                                </div>
                            </>
                        )}

                        {step === 2 && preview && (
                            <>
                                {skippedCount > 0 ? (
                                    <Button
                                        variant="ghost"
                                        nativeButton={false}
                                        render={<a href={skippedUrl} />}
                                    >
                                        <Download /> Download skipped rows
                                    </Button>
                                ) : (
                                    <Button variant="ghost" disabled>
                                        <Download /> Download skipped rows
                                    </Button>
                                )}
                                <div className="flex gap-2">
                                    <Button
                                        variant="outline"
                                        disabled={busy}
                                        onClick={() => router.visit(IMPORT_URL)}
                                    >
                                        Back
                                    </Button>
                                    <Button
                                        disabled={
                                            busy || preview.counts.new === 0
                                        }
                                        onClick={startImport}
                                    >
                                        <Upload />
                                        {busy
                                            ? percent !== null
                                                ? `Importing · ${percent}%`
                                                : 'Importing…'
                                            : `Import ${preview.counts.new} orders`}
                                    </Button>
                                </div>
                            </>
                        )}

                        {step === 3 && (
                            <>
                                <span className="text-sm text-muted-foreground">
                                    Imported by {authName ?? 'you'}
                                    {finishedAt &&
                                        ` · ${finishedAt.toLocaleTimeString(
                                            [],
                                            {
                                                hour: '2-digit',
                                                minute: '2-digit',
                                            },
                                        )}`}
                                </span>
                                <div className="flex gap-2">
                                    <Button
                                        variant="outline"
                                        onClick={() =>
                                            router.visit(orderRoute().url)
                                        }
                                    >
                                        View orders
                                    </Button>
                                    <Button
                                        onClick={() =>
                                            router.visit('/logsheets')
                                        }
                                    >
                                        <ClipboardList /> Plan logsheets
                                    </Button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
