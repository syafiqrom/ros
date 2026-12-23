import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { Badge } from '@/components/reui/badge';
import { Button } from '@/components/ui/button';
import {
    Field,
    FieldDescription,
    FieldError,
    FieldGroup,
    FieldLabel,
    FieldLegend,
    FieldSeparator,
    FieldSet,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { formatDate } from '@/lib/format';
import { index as locationsIndex, update } from '@/routes/locations';
import { getPinStatus, pinStatusBadge, type Location } from './columns';
import { LocationsMap } from './locations-map';

type LocationDetail = Location & {
    delivery_note: string | null;
    contact_updated_at: string | null;
    contact_updater: { id: number; name: string } | null;
};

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

EditLocation.layout = {
    breadcrumbs: [{ title: 'Locations', href: locationsIndex() }],
};

export default function EditLocation({
    location,
    importId,
}: {
    location: LocationDetail;
    importId: string | null;
}) {
    const { data, setData, put, processing, errors, isDirty } = useForm({
        addr1: location.addr1 ?? '',
        addr2: location.addr2 ?? '',
        city: location.city ?? '',
        region: location.region ?? '',
        latitude: location.latitude?.toString() ?? '',
        longitude: location.longitude?.toString() ?? '',
        contact_name: location.contact_name ?? '',
        phone: location.phone ?? '',
        phone2: location.phone2 ?? '',
        delivery_note: location.delivery_note ?? '',
    });

    const importQuery = importId ? { query: { import: importId } } : undefined;

    function submit(e: React.FormEvent) {
        e.preventDefault();
        put(update(location.id, importQuery).url);
    }

    const status = pinStatusBadge[getPinStatus(location)];

    const previewLocation: Location = {
        ...location,
        latitude: data.latitude === '' ? null : Number(data.latitude),
        longitude: data.longitude === '' ? null : Number(data.longitude),
    };

    return (
        <>
            <Head title={location.name} />
            <div className="flex flex-col gap-4 p-4">
                {/* Header */}
                <div className="flex items-center gap-3">
                    <Button
                        variant="outline"
                        size="icon"
                        render={<Link href={locationsIndex(importQuery)} />}
                    >
                        <ArrowLeft />
                    </Button>
                    <div className="flex-1">
                        <div className="flex items-center gap-2">
                            <h1 className="text-2xl font-bold">
                                {location.name}
                            </h1>
                            <Badge variant={status.variant}>
                                {status.label}
                            </Badge>
                            {location.zone && (
                                <Badge variant="secondary">
                                    Zone {location.zone}
                                </Badge>
                            )}
                        </div>
                    </div>
                </div>

                <div className="flex flex-col gap-4 lg:flex-row">
                    <form
                        onSubmit={submit}
                        className="w-full max-w-2xl lg:flex-1"
                    >
                        <FieldGroup>
                            <FieldSet>
                                <FieldLegend>Address</FieldLegend>
                                <FieldDescription>
                                    Imported from Excel.
                                </FieldDescription>
                                <FieldGroup>
                                    <TextField
                                        id="addr1"
                                        label="Address line 1"
                                        required
                                        value={data.addr1}
                                        onChange={(value) =>
                                            setData('addr1', value)
                                        }
                                        error={errors.addr1}
                                    />
                                    <TextField
                                        id="addr2"
                                        label="Address line 2"
                                        value={data.addr2}
                                        onChange={(value) =>
                                            setData('addr2', value)
                                        }
                                        error={errors.addr2}
                                    />
                                    <div className="grid grid-cols-2 gap-4">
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
                                            id="region"
                                            label="Region"
                                            required
                                            value={data.region}
                                            onChange={(value) =>
                                                setData('region', value)
                                            }
                                            error={errors.region}
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <TextField
                                            id="latitude"
                                            label="Latitude"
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
                                            type="number"
                                            step="any"
                                            value={data.longitude}
                                            onChange={(value) =>
                                                setData('longitude', value)
                                            }
                                            error={errors.longitude}
                                        />
                                    </div>
                                </FieldGroup>
                            </FieldSet>

                            <FieldSeparator />

                            <FieldSet>
                                <FieldLegend>Customer contact</FieldLegend>
                                <FieldDescription>
                                    Name and phone are shown to the driver.
                                </FieldDescription>
                                <FieldGroup>
                                    <TextField
                                        id="contact_name"
                                        label="Contact name"
                                        value={data.contact_name}
                                        onChange={(value) =>
                                            setData('contact_name', value)
                                        }
                                        error={errors.contact_name}
                                    />
                                    <TextField
                                        id="phone"
                                        label="Phone"
                                        type="tel"
                                        value={data.phone}
                                        onChange={(value) =>
                                            setData('phone', value)
                                        }
                                        error={errors.phone}
                                    />
                                    <TextField
                                        id="phone2"
                                        label="Second phone (optional)"
                                        type="tel"
                                        placeholder="e.g. 03-5122 4410"
                                        value={data.phone2}
                                        onChange={(value) =>
                                            setData('phone2', value)
                                        }
                                        error={errors.phone2}
                                    />
                                </FieldGroup>
                                {location.contact_updated_at && (
                                    <p className="text-sm text-muted-foreground">
                                        Contact updated by{' '}
                                        {location.contact_updater?.name ??
                                            'unknown'}{' '}
                                        ·{' '}
                                        {formatDate(
                                            location.contact_updated_at,
                                        )}
                                    </p>
                                )}
                            </FieldSet>

                            <FieldSeparator />

                            <FieldSet>
                                <FieldLegend>Note to driver</FieldLegend>
                                <FieldDescription>
                                    Shown to the driver. For example the gate to
                                    use, loading bay, or call before arriving.
                                </FieldDescription>
                                <Field data-invalid={!!errors.delivery_note}>
                                    <FieldLabel
                                        htmlFor="delivery_note"
                                        className="sr-only"
                                    >
                                        Note to driver
                                    </FieldLabel>
                                    <Textarea
                                        id="delivery_note"
                                        rows={3}
                                        maxLength={1000}
                                        placeholder="e.g. Use back gate for delivery"
                                        value={data.delivery_note}
                                        onChange={(e) =>
                                            setData(
                                                'delivery_note',
                                                e.target.value,
                                            )
                                        }
                                        aria-invalid={!!errors.delivery_note}
                                    />
                                    {errors.delivery_note && (
                                        <FieldError>
                                            {errors.delivery_note}
                                        </FieldError>
                                    )}
                                </Field>
                            </FieldSet>

                            <Field orientation="horizontal">
                                <Button
                                    type="submit"
                                    disabled={!isDirty || processing}
                                >
                                    {processing ? 'Saving...' : 'Save'}
                                </Button>
                                {isDirty && (
                                    <span className="text-sm text-muted-foreground">
                                        Unsaved changes
                                    </span>
                                )}
                            </Field>
                        </FieldGroup>
                    </form>

                    <LocationsMap
                        locations={[previewLocation]}
                        importId={importId}
                        showEditLink={false}
                        className="lg:w-auto lg:flex-1"
                    />
                </div>
            </div>
        </>
    );
}
