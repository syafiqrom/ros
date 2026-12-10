import { Head, useForm } from '@inertiajs/react';
import { Info, Sun, Sunset } from 'lucide-react';
import type { FormEvent } from 'react';
import { TimePicker } from '@/components/time-picker';
import { Badge } from '@/components/reui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Field,
    FieldDescription,
    FieldError,
    FieldLabel,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { formatDate } from '@/lib/format';
import { edit, update } from '@/routes/settings/batches';

type BatchKey = 'morning' | 'afternoon';

type Batch = {
    name: string;
    letter: string;
    load_time: string;
    depart_time: string;
    latest_return: string;
};

const BATCHES = [
    {
        key: 'morning',
        icon: Sun,
        description: 'Loading starts at the warehouse.',
    },
    {
        key: 'afternoon',
        icon: Sunset,
        description: 'Loading starts when the truck returns.',
    },
] as const;

const TIME_FIELDS: {
    key: 'load_time' | 'depart_time' | 'latest_return';
    label: string;
}[] = [
    { key: 'load_time', label: 'Load time' },
    { key: 'depart_time', label: 'Depart time' },
    { key: 'latest_return', label: 'Latest return' },
];

export default function BatchSettings({
    batches,
    updatedBy,
    updatedAt,
}: {
    batches: Record<BatchKey, Batch>;
    updatedBy: string | null;
    updatedAt: string | null;
}) {
    const {
        data,
        setData,
        setDefaults,
        reset,
        clearErrors,
        put,
        processing,
        errors,
        isDirty,
    } = useForm(batches);

    function setField(batch: BatchKey, field: keyof Batch, value: string) {
        setData(batch, { ...data[batch], [field]: value });

        if (field === 'letter') {
            clearErrors('morning.letter', 'afternoon.letter');
        } else {
            clearErrors(`${batch}.${field}`);
        }
    }

    function submit(e: FormEvent) {
        e.preventDefault();
        put(update().url, {
            preserveScroll: true,
            onSuccess: () => setDefaults(),
        });
    }

    return (
        <>
            <Head title="Batches" />

            <form onSubmit={submit} className="flex flex-col gap-4">
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h3 className="text-lg font-semibold">Batches</h3>
                        <p className="text-sm text-muted-foreground">
                            Default times for each batch. Planners can still
                            change times on a single logsheet.
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                                reset();
                                clearErrors();
                            }}
                            disabled={!isDirty || processing}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={!isDirty || processing}>
                            Save changes
                        </Button>
                    </div>
                </div>

                {BATCHES.map((batch) => {
                    const values = data[batch.key];
                    const errorFor = (field: keyof Batch) =>
                        errors[`${batch.key}.${field}` as const];
                    const Icon = batch.icon;

                    return (
                        <Card key={batch.key}>
                            <CardHeader className="flex flex-row items-start justify-between gap-4 border-b">
                                <div className="flex items-start gap-3">
                                    <Icon className="mt-0.5 size-5 text-muted-foreground" />
                                    <div>
                                        <CardTitle>
                                            {values.name || batch.key}
                                        </CardTitle>
                                        <CardDescription>
                                            {batch.description}
                                        </CardDescription>
                                    </div>
                                </div>
                                <Badge variant="outline">
                                    ID letter {values.letter || '–'}
                                </Badge>
                            </CardHeader>

                            <CardContent>
                                <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-5">
                                    <Field data-invalid={!!errorFor('name')}>
                                        <FieldLabel
                                            htmlFor={`${batch.key}_name`}
                                        >
                                            Batch name
                                        </FieldLabel>
                                        <Input
                                            id={`${batch.key}_name`}
                                            value={values.name}
                                            onChange={(e) =>
                                                setField(
                                                    batch.key,
                                                    'name',
                                                    e.target.value,
                                                )
                                            }
                                            aria-invalid={!!errorFor('name')}
                                        />
                                        {errorFor('name') && (
                                            <FieldError>
                                                {errorFor('name')}
                                            </FieldError>
                                        )}
                                    </Field>

                                    <Field data-invalid={!!errorFor('letter')}>
                                        <FieldLabel
                                            htmlFor={`${batch.key}_letter`}
                                        >
                                            ID letter
                                        </FieldLabel>
                                        <Input
                                            id={`${batch.key}_letter`}
                                            maxLength={1}
                                            value={values.letter}
                                            onChange={(e) =>
                                                setField(
                                                    batch.key,
                                                    'letter',
                                                    e.target.value.toUpperCase(),
                                                )
                                            }
                                            aria-invalid={!!errorFor('letter')}
                                        />
                                        <FieldDescription>
                                            Used in IDs, e.g. LS-261126-
                                            {values.letter || '?'}01
                                        </FieldDescription>
                                        {errorFor('letter') && (
                                            <FieldError>
                                                {errorFor('letter')}
                                            </FieldError>
                                        )}
                                    </Field>

                                    {TIME_FIELDS.map((field) => {
                                        const id = `${batch.key}_${field.key}`;
                                        const error = errorFor(field.key);

                                        return (
                                            <Field
                                                key={field.key}
                                                data-invalid={!!error}
                                            >
                                                <FieldLabel htmlFor={id}>
                                                    {field.label}
                                                </FieldLabel>
                                                <TimePicker
                                                    id={id}
                                                    value={values[field.key]}
                                                    onChange={(value) =>
                                                        setField(
                                                            batch.key,
                                                            field.key,
                                                            value,
                                                        )
                                                    }
                                                    invalid={!!error}
                                                />
                                                {error && (
                                                    <FieldError>
                                                        {error}
                                                    </FieldError>
                                                )}
                                            </Field>
                                        );
                                    })}
                                </div>
                            </CardContent>
                        </Card>
                    );
                })}

                <Alert className="border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-300">
                    <Info />
                    <AlertDescription className="text-inherit">
                        Existing logsheets keep their times. New times apply
                        from the next logsheet you create.
                        {updatedAt &&
                            ` Last changed ${formatDate(updatedAt)}${updatedBy ? ` by ${updatedBy}` : ''}.`}
                    </AlertDescription>
                </Alert>
            </form>
        </>
    );
}

BatchSettings.layout = {
    breadcrumbs: [
        { title: 'Settings', href: edit() },
        { title: 'Batches', href: edit() },
    ],
};
