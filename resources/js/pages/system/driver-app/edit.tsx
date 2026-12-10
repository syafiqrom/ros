import { Head, useForm } from '@inertiajs/react';
import { Info, KeyRound, Lock, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Badge } from '@/components/reui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Field,
    FieldError,
    FieldGroup,
    FieldLabel,
} from '@/components/ui/field';
import { formatDate } from '@/lib/format';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { edit, password, update } from '@/routes/settings/driver-app';

type Reason = {
    id: number | null;
    label: string;
    is_active: boolean;
};

export default function DriverAppSettings({
    reasons,
    otherLabel,
    passwordSet,
    passwordChangedAt,
    passwordChangedBy,
    truckCount,
}: {
    reasons: Reason[];
    otherLabel: string | null;
    passwordSet: boolean;
    passwordChangedAt: string | null;
    passwordChangedBy: string | null;
    truckCount: number;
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
    } = useForm<{ reasons: Reason[] }>({ reasons });

    const [passwordOpen, setPasswordOpen] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const passwordForm = useForm({ password: '', password_confirmation: '' });

    function closePasswordDialog() {
        setPasswordOpen(false);
        setShowPassword(false);
        passwordForm.reset();
        passwordForm.clearErrors();
    }

    function submitPassword(e: FormEvent) {
        e.preventDefault();
        passwordForm.put(password().url, {
            preserveScroll: true,
            onSuccess: () => closePasswordDialog(),
        });
    }

    function updateRow(index: number, changes: Partial<Reason>) {
        setData(
            'reasons',
            data.reasons.map((reason, i) =>
                i === index ? { ...reason, ...changes } : reason,
            ),
        );
        clearErrors(`reasons.${index}.label`, 'reasons');
    }

    function addRow() {
        setData('reasons', [
            ...data.reasons,
            { id: null, label: '', is_active: true },
        ]);
    }

    function removeRow(index: number) {
        setData(
            'reasons',
            data.reasons.filter((_, i) => i !== index),
        );
        clearErrors();
    }

    function submit(e: FormEvent) {
        e.preventDefault();
        put(update().url, {
            preserveScroll: true,
            onSuccess: (page) => {
                const saved = (page.props as unknown as { reasons: Reason[] })
                    .reasons;
                setDefaults({ reasons: saved });
                setData('reasons', saved);
            },
        });
    }

    return (
        <>
            <Head title="Driver app" />

            <div className="flex flex-col gap-4">
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h3 className="text-lg font-semibold">Driver app</h3>
                        <p className="text-sm text-muted-foreground">
                            Sign-in and status settings for the TMS driver app.
                        </p>
                    </div>
                </div>

                <Card>
                    <CardHeader className="border-b">
                        <CardTitle>Driver sign-in</CardTitle>
                        <CardDescription>
                            Drivers sign in with the truck plate number and one
                            shared password.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4">
                        <div className="flex flex-wrap items-center justify-between gap-4">
                            <div>
                                <p className="text-sm font-medium">
                                    Shared driver password
                                </p>
                                <p className="text-sm text-muted-foreground">
                                    {passwordSet
                                        ? `Last changed ${formatDate(passwordChangedAt)}${passwordChangedBy ? ` by ${passwordChangedBy}` : ''} · all ${truckCount} trucks use this password`
                                        : 'Not set yet. Drivers cannot sign in until you set one.'}
                                </p>
                            </div>
                            <Button
                                type="button"
                                onClick={() => setPasswordOpen(true)}
                            >
                                <KeyRound />
                                {passwordSet
                                    ? 'Change password'
                                    : 'Set password'}
                            </Button>
                        </div>

                        <div className="flex items-start gap-2 rounded-md border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-300">
                            <Info className="mt-0.5 size-4 shrink-0" />
                            Tell drivers the new password before you save.
                        </div>
                    </CardContent>
                </Card>

                <form onSubmit={submit}>
                    <Card className="pb-0">
                        <CardHeader className="border-b">
                            <CardTitle>Failed reasons</CardTitle>
                            <CardDescription>
                                The list drivers pick from when a delivery
                                fails.
                            </CardDescription>
                            <CardAction>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={addRow}
                                >
                                    <Plus />
                                    Add reason
                                </Button>
                            </CardAction>
                        </CardHeader>

                        <CardContent className="flex flex-col divide-y px-0">
                            {/* Column headings */}
                            <div className="grid grid-cols-[1fr_8rem_2.5rem] items-center gap-4 px-6 pb-2 text-sm text-muted-foreground">
                                <span>Reason</span>
                                <span>Show to drivers</span>
                                <span />
                            </div>

                            {data.reasons.map((reason, index) => {
                                const error = errors[`reasons.${index}.label`];

                                return (
                                    <div
                                        key={reason.id ?? `new-${index}`}
                                        className="grid grid-cols-[1fr_8rem_2.5rem] items-start gap-4 px-6 py-3"
                                    >
                                        <div className="flex flex-col gap-1">
                                            <Input
                                                value={reason.label}
                                                onChange={(e) =>
                                                    updateRow(index, {
                                                        label: e.target.value,
                                                    })
                                                }
                                                placeholder="e.g. Customer not available"
                                                autoFocus={reason.id === null}
                                                aria-invalid={!!error}
                                            />
                                            {error && (
                                                <FieldError>{error}</FieldError>
                                            )}
                                        </div>
                                        <div className="flex h-9 items-center">
                                            <Switch
                                                checked={reason.is_active}
                                                onCheckedChange={(checked) =>
                                                    updateRow(index, {
                                                        is_active: checked,
                                                    })
                                                }
                                                aria-label={`Show "${reason.label}" to drivers`}
                                            />
                                        </div>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            title="Remove"
                                            onClick={() => removeRow(index)}
                                        >
                                            <Trash2 />
                                        </Button>
                                    </div>
                                );
                            })}

                            {/* Others: locked, always last */}
                            {otherLabel && (
                                <div className="grid grid-cols-[1fr_8rem_2.5rem] items-center gap-4 px-6 py-3">
                                    <div className="flex items-center gap-3">
                                        <Lock className="size-4 shrink-0 text-muted-foreground" />
                                        <Input value={otherLabel} disabled />
                                    </div>
                                    <Badge variant="outline">
                                        Always shown
                                    </Badge>
                                    <span />
                                </div>
                            )}

                            {errors.reasons && (
                                <div className="px-6 py-3">
                                    <FieldError>{errors.reasons}</FieldError>
                                </div>
                            )}
                        </CardContent>

                        <CardFooter className="flex-wrap justify-between gap-3 border-t bg-muted/50 py-3">
                            <p className="flex items-start gap-2 text-sm text-muted-foreground">
                                <Info className="mt-0.5 size-4 shrink-0" />
                                Hidden reasons stay on past jobs but are not
                                shown to drivers. Others is always last and
                                always asks the driver to type a reason.
                            </p>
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
                                <Button
                                    type="submit"
                                    disabled={!isDirty || processing}
                                >
                                    Save reasons
                                </Button>
                            </div>
                        </CardFooter>
                    </Card>
                </form>
            </div>
            <Dialog
                open={passwordOpen}
                onOpenChange={(open) => {
                    if (!open) closePasswordDialog();
                }}
            >
                <DialogContent>
                    <form
                        onSubmit={submitPassword}
                        className="flex flex-col gap-4"
                    >
                        <DialogHeader>
                            <DialogTitle>
                                {passwordSet ? 'Change' : 'Set'} driver password
                            </DialogTitle>
                            <DialogDescription>
                                All {truckCount} trucks will use this password.
                            </DialogDescription>
                        </DialogHeader>

                        <FieldGroup>
                            <Field
                                data-invalid={!!passwordForm.errors.password}
                            >
                                <FieldLabel htmlFor="password">
                                    New password
                                </FieldLabel>
                                <div className="flex gap-2">
                                    <Input
                                        id="password"
                                        type={
                                            showPassword ? 'text' : 'password'
                                        }
                                        autoComplete="new-password"
                                        value={passwordForm.data.password}
                                        onChange={(e) =>
                                            passwordForm.setData(
                                                'password',
                                                e.target.value,
                                            )
                                        }
                                        aria-invalid={
                                            !!passwordForm.errors.password
                                        }
                                        autoFocus
                                    />
                                </div>
                                {passwordForm.errors.password && (
                                    <FieldError>
                                        {passwordForm.errors.password}
                                    </FieldError>
                                )}
                            </Field>

                            <Field>
                                <FieldLabel htmlFor="password_confirmation">
                                    Confirm password
                                </FieldLabel>
                                <Input
                                    id="password_confirmation"
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete="new-password"
                                    value={
                                        passwordForm.data.password_confirmation
                                    }
                                    onChange={(e) =>
                                        passwordForm.setData(
                                            'password_confirmation',
                                            e.target.value,
                                        )
                                    }
                                />
                            </Field>

                            <Field orientation="horizontal">
                                <Checkbox
                                    id="show_password"
                                    checked={showPassword}
                                    onCheckedChange={(checked) =>
                                        setShowPassword(checked)
                                    }
                                />
                                <FieldLabel htmlFor="show_password">
                                    Show passwords
                                </FieldLabel>
                            </Field>
                        </FieldGroup>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={closePasswordDialog}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={passwordForm.processing}
                            >
                                Save password
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

DriverAppSettings.layout = {
    breadcrumbs: [
        { title: 'Settings', href: edit() },
        { title: 'Driver app', href: edit() },
    ],
};
