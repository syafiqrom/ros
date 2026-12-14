import { Head, useForm } from '@inertiajs/react';
import type { FormEvent, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { edit, update } from '@/routes/settings/general';

type General = {
    company_name: string;
    working_days: number[];
    offline_after_min: number;
};

const DAYS = [
    { value: 1, label: 'Mon' },
    { value: 2, label: 'Tue' },
    { value: 3, label: 'Wed' },
    { value: 4, label: 'Thu' },
    { value: 5, label: 'Fri' },
    { value: 6, label: 'Sat' },
    { value: 7, label: 'Sun' },
];

// One row: label + description on the left, the input on the right
function SettingRow({
    id,
    label,
    description,
    error,
    children,
}: {
    id: string;
    label: string;
    description?: string;
    error?: string;
    children: ReactNode;
}) {
    return (
        <div className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
                <FieldLabel htmlFor={id}>{label}</FieldLabel>
                {description && (
                    <p className="text-sm text-muted-foreground">
                        {description}
                    </p>
                )}
            </div>
            <div className="flex flex-col gap-1 sm:w-80">
                {children}
                {error && <FieldError>{error}</FieldError>}
            </div>
        </div>
    );
}

export default function GeneralSettings({ general }: { general: General }) {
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
    } = useForm({
        company_name: general.company_name,
        working_days: general.working_days,
        offline_after_min: String(general.offline_after_min),
    });

    function toggleDay(day: number, checked: boolean) {
        setData(
            'working_days',
            checked
                ? [...data.working_days, day].sort((a, b) => a - b)
                : data.working_days.filter((d) => d !== day),
        );
        clearErrors('working_days');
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
            <Head title="General" />

            <form onSubmit={submit} className="flex flex-col gap-4">
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h3 className="text-lg font-semibold">General</h3>
                        <p className="text-sm text-muted-foreground">
                            Company details used across the system.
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

                {/* Company */}
                <Card>
                    <CardHeader className="border-b">
                        <CardTitle>Company</CardTitle>
                    </CardHeader>
                    <CardContent className="px-0">
                        <SettingRow
                            id="company_name"
                            label="Company name"
                            description="Shown at the top of the sidebar and on the login page."
                            error={errors.company_name}
                        >
                            <Input
                                id="company_name"
                                value={data.company_name}
                                onChange={(e) => {
                                    setData('company_name', e.target.value);
                                    clearErrors('company_name');
                                }}
                                aria-invalid={!!errors.company_name}
                            />
                        </SettingRow>
                    </CardContent>
                </Card>

                {/* Working days */}
                <Card>
                    <CardHeader className="border-b">
                        <CardTitle>Working days</CardTitle>
                        <CardDescription>
                            Reports and daily charts count these days only.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-2">
                        <div className="flex flex-wrap gap-x-6 gap-y-3">
                            {DAYS.map((day) => (
                                <label
                                    key={day.value}
                                    className="flex items-center gap-2 text-sm"
                                >
                                    <Checkbox
                                        checked={data.working_days.includes(
                                            day.value,
                                        )}
                                        onCheckedChange={(checked) =>
                                            toggleDay(day.value, checked)
                                        }
                                    />
                                    {day.label}
                                </label>
                            ))}
                        </div>
                        {errors.working_days && (
                            <FieldError>{errors.working_days}</FieldError>
                        )}
                    </CardContent>
                </Card>

                {/* Truck status */}
                <Card>
                    <CardHeader className="border-b">
                        <CardTitle>Truck status</CardTitle>
                    </CardHeader>
                    <CardContent className="px-0">
                        <SettingRow
                            id="offline_after_min"
                            label="Show a truck as Offline after"
                            description="No GPS signal for this long. Shown on Live tracking and the Dashboard."
                            error={errors.offline_after_min}
                        >
                            <div className="flex items-center gap-2 sm:justify-end">
                                <Input
                                    id="offline_after_min"
                                    type="number"
                                    min={1}
                                    max={120}
                                    className="w-24"
                                    value={data.offline_after_min}
                                    onChange={(e) => {
                                        setData(
                                            'offline_after_min',
                                            e.target.value,
                                        );
                                        clearErrors('offline_after_min');
                                    }}
                                    aria-invalid={!!errors.offline_after_min}
                                />
                                <span className="text-sm text-muted-foreground">
                                    min
                                </span>
                            </div>
                        </SettingRow>
                    </CardContent>
                </Card>
            </form>
        </>
    );
}

GeneralSettings.layout = {
    breadcrumbs: [
        { title: 'Settings', href: edit() },
        { title: 'General', href: edit() },
    ],
};
