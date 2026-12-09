import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import * as React from 'react';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Field,
    FieldDescription,
    FieldError,
    FieldGroup,
    FieldLabel,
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
import {
    index as facilitiesIndex,
    store,
    update,
} from '@/routes/settings/facilities';
import { FACILITY_TYPE_LABELS, type Facility } from './facility';

function TextField({
    id,
    label,
    value,
    onChange,
    error,
    required,
    ...inputProps
}: {
    id: string;
    label: React.ReactNode;
    value: string;
    onChange: (value: string) => void;
    error?: string;
} & Omit<React.ComponentProps<typeof Input>, 'id' | 'value' | 'onChange'>) {
    return (
        <Field data-invalid={!!error}>
            <FieldLabel htmlFor={id}>
                {label}
                {required && <span className="text-destructive">*</span>}
            </FieldLabel>
            <Input
                id={id}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                aria-invalid={!!error}
                required={required}
                {...inputProps}
            />
            {error && <FieldError>{error}</FieldError>}
        </Field>
    );
}

export default function FacilityForm({
    facility,
    types,
}: {
    facility: Facility | null;
    types: string[];
}) {
    const { data, setData, post, put, processing, errors, isDirty } = useForm({
        name: facility?.name ?? '',
        type: facility?.type ?? 'warehouse',
        address: facility?.address ?? '',
        city: facility?.city ?? '',
        postcode: facility?.postcode ?? '',
        state: facility?.state ?? '',
        latitude: facility?.latitude?.toString() ?? '',
        longitude: facility?.longitude?.toString() ?? '',
        radius_m: facility?.radius_m?.toString() ?? '200',
    });

    const typeItems = types.map((type) => ({
        label: FACILITY_TYPE_LABELS[type] ?? type,
        value: type,
    }));

    function submit(e: React.FormEvent) {
        e.preventDefault();

        if (facility) {
            put(update(facility.id).url);
        } else {
            post(store().url);
        }
    }

    const title = facility ? `Edit · ${facility.name}` : 'Add facility';

    return (
        <>
            <Head title={title} />

            <form onSubmit={submit} className="flex flex-col gap-4">
                <div className="flex items-center gap-3">
                    <Button
                        variant="outline"
                        size="icon"
                        render={<Link href={facilitiesIndex()} />}
                    >
                        <ArrowLeft />
                    </Button>
                    <h2 className="text-lg font-semibold">{title}</h2>
                </div>

                <div className="grid items-start gap-4 lg:grid-cols-2">
                    {/* Details */}
                    <Card className="overflow-visible pb-0">
                        <CardHeader>
                            <CardTitle>Details</CardTitle>
                            <CardDescription>
                                Where trucks start and end their runs.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <FieldGroup>
                                <TextField
                                    id="name"
                                    label="Name"
                                    required
                                    value={data.name}
                                    onChange={(value) => setData('name', value)}
                                    error={errors.name}
                                />

                                <Field data-invalid={!!errors.type}>
                                    <FieldLabel htmlFor="type">
                                        Type
                                        <span className="text-destructive">
                                            *
                                        </span>
                                    </FieldLabel>
                                    <Select
                                        items={typeItems}
                                        value={data.type}
                                        onValueChange={(value) =>
                                            setData(
                                                'type',
                                                value ?? 'warehouse',
                                            )
                                        }
                                    >
                                        <SelectTrigger
                                            id="type"
                                            className="w-full"
                                        >
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectGroup>
                                                {typeItems.map((item) => (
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
                                    {errors.type && (
                                        <FieldError>{errors.type}</FieldError>
                                    )}
                                </Field>

                                <TextField
                                    id="address"
                                    label="Address"
                                    required
                                    value={data.address}
                                    onChange={(value) =>
                                        setData('address', value)
                                    }
                                    error={errors.address}
                                />

                                <div className="grid gap-4 sm:grid-cols-3">
                                    <TextField
                                        id="postcode"
                                        label="Postcode"
                                        inputMode="numeric"
                                        value={data.postcode}
                                        onChange={(value) =>
                                            setData('postcode', value)
                                        }
                                        error={errors.postcode}
                                    />
                                    <TextField
                                        id="city"
                                        label="City"
                                        required
                                        value={data.city}
                                        onChange={(value) =>
                                            setData('city', value)
                                        }
                                        error={errors.city}
                                    />
                                    <TextField
                                        id="state"
                                        label="State"
                                        value={data.state}
                                        onChange={(value) =>
                                            setData('state', value)
                                        }
                                        error={errors.state}
                                    />
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <TextField
                                        id="latitude"
                                        label="Latitude"
                                        required
                                        type="number"
                                        step="any"
                                        value={data.latitude}
                                        onChange={(value) =>
                                            setData('latitude', value)
                                        }
                                        error={errors.latitude}
                                    />
                                    <TextField
                                        id="longitude"
                                        label="Longitude"
                                        required
                                        type="number"
                                        step="any"
                                        value={data.longitude}
                                        onChange={(value) =>
                                            setData('longitude', value)
                                        }
                                        error={errors.longitude}
                                    />
                                </div>

                                <Field data-invalid={!!errors.radius_m}>
                                    <FieldLabel htmlFor="radius_m">
                                        Arrival radius (m)
                                        <span className="text-destructive">
                                            *
                                        </span>
                                    </FieldLabel>
                                    <Input
                                        id="radius_m"
                                        type="number"
                                        min={50}
                                        max={5000}
                                        step={10}
                                        required
                                        value={data.radius_m}
                                        onChange={(e) =>
                                            setData('radius_m', e.target.value)
                                        }
                                        aria-invalid={!!errors.radius_m}
                                    />
                                    <FieldDescription>
                                        A truck inside this circle counts as "at
                                        the facility".
                                    </FieldDescription>
                                    {errors.radius_m && (
                                        <FieldError>
                                            {errors.radius_m}
                                        </FieldError>
                                    )}
                                </Field>
                            </FieldGroup>
                        </CardContent>

                        <CardFooter className="sticky bottom-0 justify-end gap-3 border-t bg-card py-4">
                            <Button
                                variant="outline"
                                render={<Link href={facilitiesIndex()} />}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={!isDirty || processing}
                            >
                                {facility ? 'Save changes' : 'Add facility'}
                            </Button>
                        </CardFooter>
                    </Card>

                    {/* Map */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Pin</CardTitle>
                            <CardDescription>
                                The pin should sit on the loading bay gate.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {/* Map: TODO replace with Google Maps (pin + radius circle) */}
                            <div className="flex min-h-[28rem] items-center justify-center rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
                                Map with the facility pin and arrival radius.
                                <br />
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </form>
        </>
    );
}

FacilityForm.layout = (props: { facility: Facility | null }) => ({
    breadcrumbs: [
        { title: 'Settings', href: facilitiesIndex() },
        { title: 'Facilities', href: facilitiesIndex() },
        {
            title: props.facility ? props.facility.name : 'Add facility',
            href: '#',
        },
    ],
});
