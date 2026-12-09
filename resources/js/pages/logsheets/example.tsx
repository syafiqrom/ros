import * as React from 'react';
import { Head } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';

export type Docket = {
    docket: string;
    doNo: string;
    name: string;
};

type FilterKey = keyof Docket;

// TODO remove once the controller passes `dockets` as an Inertia prop
const SAMPLE: Docket[] = [
    {
        docket: 'SDN00145400',
        doNo: '802108845',
        name: 'DAIKIN MALAYSIA SALES & SERVICE SDN BHD',
    },
    {
        docket: 'SDN00145401',
        doNo: '802141917',
        name: 'PANASONIC MANUFACTURING MALAYSIA BHD',
    },
    {
        docket: 'SDN00145402',
        doNo: '802141782',
        name: 'SAMSUNG ELECTRONICS (M) SDN BHD',
    },
    {
        docket: 'SDN00145403',
        doNo: '802108852',
        name: 'TOSHIBA TEC MALAYSIA SDN BHD',
    },
    {
        docket: 'SDN00145404',
        doNo: '802108860',
        name: 'DAIKIN AIR-CONDITIONING (M) SDN BHD',
    },
    {
        docket: 'SDN00145405',
        doNo: '802108873',
        name: 'SHARP ELECTRONICS MALAYSIA SDN BHD',
    },
    {
        docket: 'SDN00145406',
        doNo: '802108874',
        name: 'LG ELECTRONICS MALAYSIA SDN BHD',
    },
    {
        docket: 'SDN00145407',
        doNo: '802108881',
        name: 'MITSUBISHI ELECTRIC SALES MALAYSIA',
    },
    {
        docket: 'SDN00145408',
        doNo: '802108890',
        name: 'HITACHI ASIA (MALAYSIA) SDN BHD',
    },
    {
        docket: 'SDN00145409',
        doNo: '802108895',
        name: 'SONY EMCS (MALAYSIA) SDN BHD',
    },
];

const FILTERS: { key: FilterKey; placeholder: string; label: string }[] = [
    { key: 'docket', placeholder: 'Filter docket', label: 'Filter docket' },
    { key: 'doNo', placeholder: 'Filter DO', label: 'Filter customer DO' },
    { key: 'name', placeholder: 'Filter name', label: 'Filter customer name' },
];

export default function DocketGridPage({
    dockets = SAMPLE,
}: {
    dockets?: Docket[];
}) {
    const [filters, setFilters] = React.useState<Record<FilterKey, string>>({
        docket: '',
        doNo: '',
        name: '',
    });
    const [selected, setSelected] = React.useState<Set<string>>(new Set());

    const rows = React.useMemo(
        () =>
            dockets.filter((r) =>
                FILTERS.every(({ key }) =>
                    r[key]
                        .toLowerCase()
                        .includes(filters[key].trim().toLowerCase()),
                ),
            ),
        [dockets, filters],
    );

    const selectedVisible = rows.filter((r) => selected.has(r.docket)).length;
    const allChecked = rows.length > 0 && selectedVisible === rows.length;
    const someChecked = selectedVisible > 0 && selectedVisible < rows.length;

    const toggleRow = (docket: string, checked: boolean) =>
        setSelected((prev) => {
            const next = new Set(prev);
            if (checked) next.add(docket);
            else next.delete(docket);
            return next;
        });

    const toggleAll = (checked: boolean) =>
        setSelected((prev) => {
            const next = new Set(prev);
            rows.forEach((r) =>
                checked ? next.add(r.docket) : next.delete(r.docket),
            );
            return next;
        });

    return (
        <>
            <Head title="Dockets" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div>
                    <h1 className="text-2xl font-bold">Dockets</h1>
                    <p className="text-muted-foreground">
                        Filter by docket, DO or customer, then select the rows
                        you want.
                    </p>
                </div>

                <div className="overflow-hidden rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-muted/50">
                                <TableHead className="w-12">
                                    <Checkbox
                                        aria-label="Select all visible rows"
                                        checked={allChecked}
                                        indeterminate={someChecked}
                                        onCheckedChange={(v) =>
                                            toggleAll(Boolean(v))
                                        }
                                    />
                                </TableHead>
                                <TableHead>Docket</TableHead>
                                <TableHead>Customer DO</TableHead>
                                <TableHead>Customer Name</TableHead>
                            </TableRow>
                            <TableRow className="hover:bg-transparent">
                                <TableHead />
                                {FILTERS.map(({ key, placeholder, label }) => (
                                    <TableHead key={key} className="py-2">
                                        <div className="relative">
                                            <Search className="absolute top-1/2 left-2 size-4 -translate-y-1/2 text-muted-foreground" />
                                            <Input
                                                className="pl-8 font-normal"
                                                placeholder={placeholder}
                                                aria-label={label}
                                                value={filters[key]}
                                                onChange={(e) =>
                                                    setFilters((prev) => ({
                                                        ...prev,
                                                        [key]: e.target.value,
                                                    }))
                                                }
                                            />
                                        </div>
                                    </TableHead>
                                ))}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {rows.length === 0 ? (
                                <TableRow>
                                    <TableCell
                                        colSpan={4}
                                        className="h-24 text-center text-muted-foreground"
                                    >
                                        No dockets match these filters.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                rows.map((r) => (
                                    <TableRow
                                        key={r.docket}
                                        data-state={
                                            selected.has(r.docket)
                                                ? 'selected'
                                                : undefined
                                        }
                                    >
                                        <TableCell>
                                            <Checkbox
                                                aria-label={`Select ${r.docket}`}
                                                checked={selected.has(r.docket)}
                                                onCheckedChange={(v) =>
                                                    toggleRow(
                                                        r.docket,
                                                        Boolean(v),
                                                    )
                                                }
                                            />
                                        </TableCell>
                                        <TableCell>{r.docket}</TableCell>
                                        <TableCell>{r.doNo}</TableCell>
                                        <TableCell>{r.name}</TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>

                <p className="text-sm text-muted-foreground">
                    {rows.length} of {dockets.length} rows shown,{' '}
                    {selected.size} selected
                </p>
            </div>
        </>
    );
}
