import { router } from '@inertiajs/react';
import {
    endOfMonth,
    format,
    parseISO,
    startOfMonth,
    subDays,
    subMonths,
} from 'date-fns';
import { CalendarIcon, ChevronDownIcon, Truck } from 'lucide-react';
import { useState } from 'react';
import type { DateRange } from 'react-day-picker';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import type { ReportFilterOptions, ReportFilterValues } from '@/types';

export function filterQuery(
    filters: ReportFilterValues,
): Record<string, string | number> {
    const query: Record<string, string | number> = {};

    for (const [key, value] of Object.entries(filters)) {
        if (value !== null && value !== '') {
            query[key] = value;
        }
    }

    return query;
}

export function formatRange(filters: ReportFilterValues): string {
    return `${format(parseISO(filters.from), 'd MMM')} – ${format(parseISO(filters.to), 'd MMM yyyy')}`;
}

export function ReportFilters({
    url,
    filters,
    vehicles,
    zones,
    maxDays,
}: ReportFilterOptions & { url: string }) {
    const [dateOpen, setDateOpen] = useState(false);
    const [range, setRange] = useState<DateRange | undefined>();

    function applyFilters(changes: Partial<ReportFilterValues>) {
        router.get(url, filterQuery({ ...filters, ...changes }), {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    }

    function applyRange() {
        if (!range?.from || !range.to) return;

        applyFilters({
            from: format(range.from, 'yyyy-MM-dd'),
            to: format(range.to, 'yyyy-MM-dd'),
        });
        setDateOpen(false);
    }

    function applyPreset(from: string, to: string) {
        applyFilters({ from, to });
        setDateOpen(false);
    }

    const today = new Date();
    const lastMonth = subMonths(today, 1);

    const presets = [
        { label: 'Today', from: today, to: today },
        { label: 'Yesterday', from: subDays(today, 1), to: subDays(today, 1) },
        { label: 'Last 7 days', from: subDays(today, 6), to: today },
        { label: 'Last 30 days', from: subDays(today, 29), to: today },
        { label: 'This month', from: startOfMonth(today), to: today },
        {
            label: 'Last month',
            from: startOfMonth(lastMonth),
            to: endOfMonth(lastMonth),
        },
    ].map((preset) => ({
        label: preset.label,
        from: format(preset.from, 'yyyy-MM-dd'),
        to: format(preset.to, 'yyyy-MM-dd'),
    }));

    const truckItems = [
        { label: 'All trucks', value: 'all' },
        ...vehicles.map((v) => ({
            label: v.plate_number,
            value: String(v.id),
        })),
    ];

    const zoneItems = [
        { label: 'All zones', value: 'all' },
        ...zones.map((zone) => ({ label: zone, value: zone })),
    ];

    return (
        <div className="flex flex-wrap gap-2">
            {/* Date range */}
            <Popover
                open={dateOpen}
                onOpenChange={(open) => {
                    setDateOpen(open);
                    if (open) {
                        setRange({
                            from: parseISO(filters.from),
                            to: parseISO(filters.to),
                        });
                    }
                }}
            >
                <PopoverTrigger
                    render={
                        <Button variant="outline" className="font-normal">
                            <CalendarIcon />
                            {formatRange(filters)}
                            <ChevronDownIcon data-icon="inline-end" />
                        </Button>
                    }
                />
                <PopoverContent className="w-auto p-0" align="end">
                    <div className="flex flex-col sm:flex-row">
                        {/* Presets */}
                        <div className="flex flex-wrap gap-1 border-b p-2 sm:flex-col sm:border-r sm:border-b-0">
                            {presets.map((preset) => {
                                const active =
                                    preset.from === filters.from &&
                                    preset.to === filters.to;

                                return (
                                    <Button
                                        key={preset.label}
                                        variant={active ? 'secondary' : 'ghost'}
                                        size="sm"
                                        className="justify-start"
                                        onClick={() =>
                                            applyPreset(preset.from, preset.to)
                                        }
                                    >
                                        {preset.label}
                                    </Button>
                                );
                            })}
                        </div>

                        {/* Custom range */}
                        <div>
                            <Calendar
                                mode="range"
                                numberOfMonths={2}
                                selected={range}
                                onSelect={setRange}
                                defaultMonth={range?.from}
                                max={maxDays - 1}
                                disabled={{ after: today }}
                            />
                            <div className="flex items-center justify-between gap-2 border-t p-3">
                                <p className="text-xs text-muted-foreground">
                                    Up to {maxDays} days
                                </p>
                                <div className="flex gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setDateOpen(false)}
                                    >
                                        Cancel
                                    </Button>
                                    <Button
                                        size="sm"
                                        disabled={!range?.from || !range.to}
                                        onClick={applyRange}
                                    >
                                        Apply
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </PopoverContent>
            </Popover>

            {/* Truck */}
            <Select
                items={truckItems}
                value={filters.vehicle ? String(filters.vehicle) : 'all'}
                onValueChange={(value) =>
                    applyFilters({
                        vehicle: !value || value === 'all' ? null : value,
                    })
                }
            >
                <SelectTrigger className="w-40">
                    <Truck />
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    <SelectGroup>
                        {truckItems.map((item) => (
                            <SelectItem key={item.value} value={item.value}>
                                {item.label}
                            </SelectItem>
                        ))}
                    </SelectGroup>
                </SelectContent>
            </Select>

            {/* Zone */}
            <Select
                items={zoneItems}
                value={filters.zone ?? 'all'}
                onValueChange={(value) =>
                    applyFilters({
                        zone: !value || value === 'all' ? null : value,
                    })
                }
            >
                <SelectTrigger className="w-32">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    <SelectGroup>
                        {zoneItems.map((item) => (
                            <SelectItem key={item.value} value={item.value}>
                                {item.label}
                            </SelectItem>
                        ))}
                    </SelectGroup>
                </SelectContent>
            </Select>
        </div>
    );
}
