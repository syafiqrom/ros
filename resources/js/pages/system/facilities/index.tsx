import { Head, Link, router } from '@inertiajs/react';
import { Pencil, Plus, Trash2, Warehouse } from 'lucide-react';
import * as React from 'react';
import { Badge } from '@/components/reui/badge';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    create,
    defaultMethod,
    destroy,
    edit,
    index as facilitiesIndex,
} from '@/routes/settings/facilities';
import { FACILITY_TYPE_LABELS, type Facility } from './facility';

export default function FacilitiesPage({
    facilities,
}: {
    facilities: Facility[];
}) {
    const [toDelete, setToDelete] = React.useState<Facility | null>(null);

    const [toMakeDefault, setToMakeDefault] = React.useState<Facility | null>(
        null,
    );
    const currentDefault = facilities.find((facility) => facility.is_default);

    function confirmMakeDefault() {
        if (!toMakeDefault) return;

        router.patch(
            defaultMethod(toMakeDefault.id).url,
            {},
            {
                preserveScroll: true,
                onFinish: () => setToMakeDefault(null),
            },
        );
    }

    function confirmDelete() {
        if (!toDelete) return;

        router.delete(destroy(toDelete.id).url, {
            preserveScroll: true,
            onFinish: () => setToDelete(null),
        });
    }

    return (
        <div className="flex flex-col gap-4">
            <Head title="Facilities" />

            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h3 className="text-lg font-semibold">Facilities</h3>
                    <p className="text-sm text-muted-foreground">
                        Starting points for logsheets. Runs start from the
                        default facility.
                    </p>
                </div>
                <Button render={<Link href={create()} />}>
                    <Plus />
                    Add facility
                </Button>
            </div>

            <Card size="sm">
                <CardHeader>
                    <CardTitle>
                        {facilities.length}{' '}
                        {facilities.length === 1 ? 'facility' : 'facilities'}
                    </CardTitle>
                </CardHeader>

                <CardContent className="flex flex-col divide-y">
                    {facilities.length === 0 && (
                        <p className="py-8 text-center text-sm text-muted-foreground">
                            No facilities yet. Add the warehouse your trucks
                            start from.
                        </p>
                    )}

                    {facilities.map((facility) => (
                        <div
                            key={facility.id}
                            className="flex flex-wrap items-center gap-3 py-3"
                        >
                            <div className="flex size-9 items-center justify-center rounded-md bg-muted">
                                <Warehouse className="size-4" />
                            </div>

                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-medium">
                                        {facility.name}
                                    </span>
                                    <Badge variant="outline">
                                        {FACILITY_TYPE_LABELS[facility.type] ??
                                            facility.type}
                                    </Badge>
                                    {facility.is_default && (
                                        <Badge
                                            variant="outline"
                                            className="border-blue-500/15 bg-blue-500/10 text-blue-700 dark:border-blue-500/25 dark:bg-blue-500/15 dark:text-blue-400"
                                        >
                                            Default start
                                        </Badge>
                                    )}
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    {[
                                        facility.address,
                                        [facility.postcode, facility.city]
                                            .filter(Boolean)
                                            .join(' '),
                                        facility.state,
                                    ]
                                        .filter(Boolean)
                                        .join(', ')}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {facility.latitude.toFixed(4)},{' '}
                                    {facility.longitude.toFixed(4)} · radius{' '}
                                    {facility.radius_m} m
                                </p>
                            </div>

                            <div className="flex items-center gap-2">
                                {!facility.is_default && (
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() =>
                                            setToMakeDefault(facility)
                                        }
                                    >
                                        Set as default
                                    </Button>
                                )}
                                <Button
                                    variant="outline"
                                    size="sm"
                                    render={<Link href={edit(facility.id)} />}
                                >
                                    <Pencil />
                                    Edit
                                </Button>
                                {!facility.is_default && (
                                    <Button
                                        variant="ghost"
                                        size="icon-sm"
                                        aria-label={`Delete ${facility.name}`}
                                        onClick={() => setToDelete(facility)}
                                    >
                                        <Trash2 />
                                    </Button>
                                )}
                            </div>
                        </div>
                    ))}
                </CardContent>
            </Card>

            <AlertDialog
                open={toDelete !== null}
                onOpenChange={(open) => {
                    if (!open) setToDelete(null);
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete facility?</AlertDialogTitle>
                        <AlertDialogDescription>
                            "{toDelete?.name}" will be permanently deleted.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            variant="destructive"
                            onClick={confirmDelete}
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <AlertDialog
                open={toMakeDefault !== null}
                onOpenChange={(open) => {
                    if (!open) setToMakeDefault(null);
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Set as default start point?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            New logsheets will start from "{toMakeDefault?.name}
                            "
                            {currentDefault &&
                                ` instead of "${currentDefault.name}"`}
                            . This applies to all planners.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmMakeDefault}>
                            Set as default
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}

FacilitiesPage.layout = {
    breadcrumbs: [
        { title: 'Settings', href: facilitiesIndex() },
        { title: 'Facilities', href: facilitiesIndex() },
    ],
};
