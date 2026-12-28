import { Head, router, usePoll } from '@inertiajs/react';
import { CalendarDays, ChevronRight, Search, Truck } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/reui/badge';
import { DropLegend, DropStrip, type Drop } from '@/components/drop-strip';
import {
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
} from '@/components/ui/input-group';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { index as activeJobs } from '@/routes/active-jobs';
import { show as showLogsheet } from '@/routes/logsheets';

type ActiveLogsheet = {
    id: number;
    code: string;
    batch: 'morning' | 'afternoon';
    plate_number: string | null;
    zone: string | null;
    drops: Drop[];
    done: number;
    failed: number;
    now_at: { drop: number; customer: string | null } | null;
};

type Batch = 'all' | 'morning' | 'afternoon';

const BATCHES: { value: Batch; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'morning', label: 'Morning' },
    { value: 'afternoon', label: 'Afternoon' },
];

// sorted list of the different values, without empty ones
const unique = (values: (string | null)[]) =>
    [
        ...new Set(values.filter((value): value is string => value !== null)),
    ].sort();

export default function ActiveJobs({
    logsheets,
    date,
}: {
    logsheets: ActiveLogsheet[];
    date: string;
}) {
    // Reload only the logsheets every minute, like the wireframe says
    usePoll(60_000, { only: ['logsheets'] });

    const [batch, setBatch] = useState<Batch>('all');
    const [search, setSearch] = useState('');
    const [truck, setTruck] = useState('all');
    const [zone, setZone] = useState('all');

    // Search, truck and zone first, so the tab counts match the other filters
    const query = search.trim().toLowerCase();
    const matching = logsheets.filter(
        (logsheet) =>
            (truck === 'all' || logsheet.plate_number === truck) &&
            (zone === 'all' || logsheet.zone === zone) &&
            (query === '' ||
                logsheet.code.toLowerCase().includes(query) ||
                (logsheet.plate_number ?? '').toLowerCase().includes(query)),
    );

    const inBatch = (value: Batch) =>
        value === 'all'
            ? matching
            : matching.filter((logsheet) => logsheet.batch === value);

    const visible = inBatch(batch);
    const batchLabel = BATCHES.find((item) => item.value === batch)?.label;

    const truckItems = [
        { value: 'all', label: 'All trucks' },
        ...unique(logsheets.map((logsheet) => logsheet.plate_number)).map(
            (plate) => ({ value: plate, label: plate }),
        ),
    ];

    const zoneItems = [
        { value: 'all', label: 'All zones' },
        ...unique(logsheets.map((logsheet) => logsheet.zone)).map((code) => ({
            value: code,
            label: code,
        })),
    ];

    return (
        <>
            <Head title="Active jobs" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className="grid">
                    <h1 className="text-2xl font-bold">Active jobs</h1>
                    <p className="text-muted-foreground">
                        Today's running logsheets, one box per drop in route
                        order.
                    </p>
                </div>

                {/* Tabs + date | search, truck, zone */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-4">
                        <Tabs value={batch} onValueChange={setBatch}>
                            <TabsList>
                                {BATCHES.map((item) => (
                                    <TabsTrigger
                                        key={item.value}
                                        value={item.value}
                                    >
                                        {item.label}
                                        <span className="ml-1 text-muted-foreground">
                                            ({inBatch(item.value).length})
                                        </span>
                                    </TabsTrigger>
                                ))}
                            </TabsList>
                        </Tabs>
                        <span className="flex items-center gap-2 text-sm">
                            <CalendarDays className="size-4 text-muted-foreground" />
                            Today, {date}
                        </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <InputGroup className="w-48">
                            <InputGroupAddon>
                                <Search />
                            </InputGroupAddon>
                            <InputGroupInput
                                placeholder="Search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </InputGroup>

                        <Select
                            items={truckItems}
                            value={truck}
                            onValueChange={(value) => setTruck(value ?? 'all')}
                        >
                            <SelectTrigger className="w-40">
                                <Truck />
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectGroup>
                                    {truckItems.map((item) => (
                                        <SelectItem
                                            key={item.value}
                                            value={item.value}
                                        >
                                            {item.label}
                                        </SelectItem>
                                    ))}
                                </SelectGroup>
                            </SelectContent>
                        </Select>

                        <Select
                            items={zoneItems}
                            value={zone}
                            onValueChange={(value) => setZone(value ?? 'all')}
                        >
                            <SelectTrigger className="w-32">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectGroup>
                                    {zoneItems.map((item) => (
                                        <SelectItem
                                            key={item.value}
                                            value={item.value}
                                        >
                                            {item.label}
                                        </SelectItem>
                                    ))}
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                {/* "Afternoon · 7 running" | legend */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-semibold">
                        {batchLabel} · {visible.length} running
                    </h2>
                    <DropLegend />
                </div>

                <div className="overflow-hidden rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Logsheet</TableHead>
                                <TableHead>Truck</TableHead>
                                <TableHead>Zone</TableHead>
                                <TableHead className="w-80">Drops</TableHead>
                                <TableHead>Failed</TableHead>
                                <TableHead>Now at</TableHead>
                                <TableHead className="w-10" />
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {visible.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={7}
                                        className="h-24 text-center text-muted-foreground"
                                    >
                                        {logsheets.length === 0
                                            ? 'No logsheets running right now.'
                                            : 'No logsheets match these filters.'}
                                    </TableCell>
                                </TableRow>
                            )}
                            {visible.map((logsheet) => (
                                <TableRow
                                    key={logsheet.id}
                                    onClick={() =>
                                        router.visit(
                                            showLogsheet.url(logsheet.id),
                                        )
                                    }
                                    className="cursor-pointer"
                                >
                                    <TableCell>
                                        <div className="font-semibold">
                                            {logsheet.code}
                                        </div>
                                        <div className="text-sm text-muted-foreground capitalize">
                                            {logsheet.batch} ·{' '}
                                            {logsheet.drops.length} drops
                                        </div>
                                    </TableCell>
                                    <TableCell className="font-semibold">
                                        {logsheet.plate_number ?? '-'}
                                    </TableCell>
                                    <TableCell>
                                        {logsheet.zone && (
                                            <Badge variant="outline">
                                                {logsheet.zone}
                                            </Badge>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-3">
                                            <DropStrip
                                                drops={logsheet.drops}
                                                className="flex-1"
                                            />
                                            <span className="text-muted-foreground tabular-nums">
                                                {logsheet.done} /{' '}
                                                {logsheet.drops.length}
                                            </span>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        {logsheet.failed > 0 ? (
                                            <Badge variant="destructive-light">
                                                {logsheet.failed}
                                            </Badge>
                                        ) : (
                                            <span className="text-muted-foreground">
                                                —
                                            </span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        {logsheet.now_at ? (
                                            <>
                                                <div className="max-w-48 truncate">
                                                    {logsheet.now_at.customer ??
                                                        '-'}
                                                </div>
                                                <div className="text-sm text-muted-foreground">
                                                    Drop {logsheet.now_at.drop}
                                                </div>
                                            </>
                                        ) : (
                                            <span className="text-muted-foreground">
                                                —
                                            </span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <ChevronRight className="size-4 text-muted-foreground" />
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </div>
        </>
    );
}

ActiveJobs.layout = {
    breadcrumbs: [{ title: 'Active jobs', href: activeJobs() }],
};
