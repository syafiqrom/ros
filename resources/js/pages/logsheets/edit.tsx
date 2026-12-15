import * as React from 'react';
import { format, parseISO } from 'date-fns';
import { ChevronDownIcon } from 'lucide-react';
import { Head, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { TimePicker } from '@/components/time-picker';
import { Badge } from '@/components/ui/badge';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import {
    Field,
    FieldDescription,
    FieldError,
    FieldGroup,
    FieldLabel,
    FieldLegend,
    FieldSet,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { index as logsheetsIndex, update, assign } from '@/routes/logsheets';

type VehicleOption = { id: number; plate_number: string };
type Taken = { zones: string[]; vehicle_ids: string[] };

function UsedBadge() {
    return (
        <Badge
            variant="secondary"
            className="ml-auto bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300"
        >
            Used
        </Badge>
    );
}

type LogsheetData = {
    id: number;
    code: string;
    delivery_date: string;
    batch: string;
    zone: string;
    load_time: string;
    depart_time: string;
    status: string;
    notes: string;
    vehicle_id: string;
};

const batchItems = [
    { label: 'Morning', value: 'morning' },
    { label: 'Afternoon', value: 'afternoon' },
];

const statusItems = [
    { label: 'Draft', value: 'draft' },
    { label: 'Ready', value: 'ready' },
    { label: 'Ongoing', value: 'ongoing' },
    { label: 'Completed', value: 'completed' },
];

const zoneItems = Array.from({ length: 13 }, (_, i) => {
    const z = `L${String(i + 1).padStart(2, '0')}`;
    return { label: z, value: z };
});

export default function EditLogsheet({
    logsheet,
    vehicles,
    taken,
}: {
    logsheet: LogsheetData;
    vehicles: VehicleOption[];
    taken: Taken;
}) {
    const { data, setData, put, processing, errors } = useForm({
        delivery_date: logsheet.delivery_date,
        batch: logsheet.batch,
        zone: logsheet.zone,
        load_time: logsheet.load_time,
        depart_time: logsheet.depart_time,
        status: logsheet.status,
        notes: logsheet.notes,
        vehicle_id: logsheet.vehicle_id,
    });

    const selectedDate = data.delivery_date
        ? parseISO(data.delivery_date)
        : undefined;

    const takenZones = React.useMemo(() => new Set(taken.zones), [taken.zones]);
    const takenVehicles = React.useMemo(
        () => new Set(taken.vehicle_ids),
        [taken.vehicle_ids],
    );

    // Re-fetch only the `taken` prop when batch or delivery date changes
    const isFirstRender = React.useRef(true);
    React.useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return; // initial `taken` already matches the logsheet's values
        }
        if (!data.batch || !data.delivery_date) return;

        router.get(
            window.location.pathname,
            { batch: data.batch, delivery_date: data.delivery_date },
            {
                only: ['taken'],
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    }, [data.batch, data.delivery_date]);

    const vehicleItems = vehicles.map((v) => ({
        label: v.plate_number,
        value: String(v.id),
    }));

    function submit(e: FormEvent) {
        e.preventDefault();
        put(update(logsheet.id).url);
    }

    return (
        <>
            <Head title={`Edit ${logsheet.code}`} />
            <div className="w-full max-w-md p-4">
                <form onSubmit={submit}>
                    <FieldGroup>
                        <FieldSet>
                            <FieldLegend>Edit Logsheet</FieldLegend>
                            <FieldDescription>
                                Update the details of {logsheet.code}
                            </FieldDescription>

                            <FieldGroup>
                                <Field>
                                    <FieldLabel htmlFor="code">
                                        Logsheet code
                                    </FieldLabel>
                                    <Input
                                        id="code"
                                        value={logsheet.code}
                                        disabled
                                        readOnly
                                    />
                                </Field>

                                <Field data-invalid={!!errors.status}>
                                    <FieldLabel>Status</FieldLabel>
                                    <Select
                                        items={statusItems}
                                        value={data.status || null}
                                        onValueChange={(v) =>
                                            setData('status', v ?? '')
                                        }
                                    >
                                        <SelectTrigger
                                            aria-invalid={!!errors.status}
                                        >
                                            <SelectValue placeholder="Select a status" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectGroup>
                                                {statusItems.map((item) => (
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
                                    {errors.status && (
                                        <FieldError>{errors.status}</FieldError>
                                    )}
                                </Field>

                                <Field data-invalid={!!errors.batch}>
                                    <FieldLabel>Batch</FieldLabel>
                                    <Select
                                        items={batchItems}
                                        value={data.batch || null}
                                        onValueChange={(v) =>
                                            setData('batch', v ?? '')
                                        }
                                    >
                                        <SelectTrigger
                                            aria-invalid={!!errors.batch}
                                        >
                                            <SelectValue placeholder="Select a batch" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectGroup>
                                                {batchItems.map((item) => (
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
                                    {errors.batch && (
                                        <FieldError>{errors.batch}</FieldError>
                                    )}
                                </Field>

                                <div className="grid grid-cols-2 gap-4">
                                    <Field
                                        data-invalid={!!errors.delivery_date}
                                    >
                                        <FieldLabel htmlFor="delivery_date">
                                            Delivery date
                                        </FieldLabel>
                                        <Popover>
                                            <PopoverTrigger
                                                render={
                                                    <Button
                                                        id="delivery_date"
                                                        type="button"
                                                        variant="outline"
                                                        data-empty={
                                                            !selectedDate
                                                        }
                                                        className="w-full justify-between text-left font-normal data-[empty=true]:text-muted-foreground"
                                                    >
                                                        {selectedDate ? (
                                                            format(
                                                                selectedDate,
                                                                'PPP',
                                                            )
                                                        ) : (
                                                            <span>
                                                                Select a date
                                                            </span>
                                                        )}
                                                        <ChevronDownIcon data-icon="inline-end" />
                                                    </Button>
                                                }
                                            />
                                            <PopoverContent
                                                className="w-auto p-0"
                                                align="start"
                                            >
                                                <Calendar
                                                    mode="single"
                                                    selected={selectedDate}
                                                    onSelect={(d) =>
                                                        setData(
                                                            'delivery_date',
                                                            d
                                                                ? format(
                                                                      d,
                                                                      'yyyy-MM-dd',
                                                                  )
                                                                : '',
                                                        )
                                                    }
                                                    defaultMonth={selectedDate}
                                                />
                                            </PopoverContent>
                                        </Popover>
                                        {errors.delivery_date && (
                                            <FieldError>
                                                {errors.delivery_date}
                                            </FieldError>
                                        )}
                                    </Field>

                                    <Field data-invalid={!!errors.zone}>
                                        <FieldLabel>Zone</FieldLabel>
                                        <Select
                                            items={zoneItems}
                                            value={data.zone || null}
                                            onValueChange={(v) =>
                                                setData('zone', v ?? '')
                                            }
                                        >
                                            <SelectTrigger
                                                aria-invalid={!!errors.zone}
                                            >
                                                <SelectValue placeholder="Select a zone" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectGroup>
                                                    {zoneItems.map((item) => (
                                                        <SelectItem
                                                            key={item.value}
                                                            value={item.value}
                                                        >
                                                            <span className="flex w-full items-center gap-2">
                                                                {item.label}
                                                                {takenZones.has(
                                                                    item.value,
                                                                ) && (
                                                                    <UsedBadge />
                                                                )}
                                                            </span>
                                                        </SelectItem>
                                                    ))}
                                                </SelectGroup>
                                            </SelectContent>
                                        </Select>
                                        {errors.zone && (
                                            <FieldError>
                                                {errors.zone}
                                            </FieldError>
                                        )}
                                    </Field>
                                </div>

                                <Field data-invalid={!!errors.vehicle_id}>
                                    <FieldLabel>Truck</FieldLabel>
                                    <Select
                                        items={vehicleItems}
                                        value={data.vehicle_id || null}
                                        onValueChange={(v) =>
                                            setData('vehicle_id', v ?? '')
                                        }
                                    >
                                        <SelectTrigger
                                            aria-invalid={!!errors.vehicle_id}
                                        >
                                            <SelectValue placeholder="Select a truck" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectGroup>
                                                {vehicleItems.map((item) => (
                                                    <SelectItem
                                                        key={item.value}
                                                        value={item.value}
                                                    >
                                                        <span className="flex w-full items-center gap-2">
                                                            {item.label}
                                                            {takenVehicles.has(
                                                                item.value,
                                                            ) && <UsedBadge />}
                                                        </span>
                                                    </SelectItem>
                                                ))}
                                            </SelectGroup>
                                        </SelectContent>
                                    </Select>
                                    {errors.vehicle_id && (
                                        <FieldError>
                                            {errors.vehicle_id}
                                        </FieldError>
                                    )}
                                </Field>

                                <div className="grid grid-cols-2 gap-4">
                                    <Field data-invalid={!!errors.load_time}>
                                        <FieldLabel htmlFor="load_time">
                                            Load time
                                        </FieldLabel>
                                        <TimePicker
                                            id="load_time"
                                            value={data.load_time}
                                            onChange={(v) =>
                                                setData('load_time', v)
                                            }
                                            invalid={!!errors.load_time}
                                        />
                                        {errors.load_time && (
                                            <FieldError>
                                                {errors.load_time}
                                            </FieldError>
                                        )}
                                    </Field>

                                    <Field data-invalid={!!errors.depart_time}>
                                        <FieldLabel htmlFor="depart_time">
                                            Depart time
                                        </FieldLabel>
                                        <TimePicker
                                            id="depart_time"
                                            value={data.depart_time}
                                            onChange={(v) =>
                                                setData('depart_time', v)
                                            }
                                            invalid={!!errors.depart_time}
                                        />
                                        {errors.depart_time && (
                                            <FieldError>
                                                {errors.depart_time}
                                            </FieldError>
                                        )}
                                    </Field>
                                </div>

                                <Field data-invalid={!!errors.notes}>
                                    <FieldLabel htmlFor="notes">
                                        Notes
                                    </FieldLabel>
                                    <Input
                                        id="notes"
                                        value={data.notes}
                                        onChange={(e) =>
                                            setData('notes', e.target.value)
                                        }
                                        aria-invalid={!!errors.notes}
                                    />
                                    {errors.notes && (
                                        <FieldError>{errors.notes}</FieldError>
                                    )}
                                </Field>

                                <Field orientation="horizontal">
                                    <Button type="submit" disabled={processing}>
                                        {processing
                                            ? 'Saving...'
                                            : 'Save Changes'}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => window.history.back()}
                                    >
                                        Cancel
                                    </Button>
                                </Field>
                            </FieldGroup>
                        </FieldSet>
                    </FieldGroup>
                </form>
            </div>
        </>
    );
}

EditLogsheet.layout = (props: { logsheet: LogsheetData }) => ({
    breadcrumbs: [
        { title: 'Logsheets', href: logsheetsIndex() },
        { title: props.logsheet.code, href: assign(props.logsheet.id) },
        { title: 'Edit', href: '#' },
    ],
});
