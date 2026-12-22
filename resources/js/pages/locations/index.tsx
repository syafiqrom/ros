import * as React from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
    getColumns,
    getPinStatus,
    needsContact,
    pinStatusBadge,
    PIN_STATUSES,
    type Location,
    type PinsStatus,
} from './columns';
import { DataTable } from '@/components/ui/data-table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { index as locationsRoute } from '@/routes/locations';
import { create as createLogsheet } from '@/routes/logsheets';
import { index as ordersIndex } from '@/routes/orders';
import {
    ContactFilterMenu,
    ZoneFilterMenu,
    type ContactFilter,
} from './filters';
import { CircleCheck, MapPin, X } from 'lucide-react';
import { LocationsMap } from './locations-map';

LocationsPage.layout = {
    breadcrumbs: [{ title: 'Locations', href: locationsRoute() }],
};

export default function LocationsPage({
    locations,
    importId,
    geocoding,
}: {
    locations: Location[];
    importId: string | null;
    geocoding: number;
}) {
    React.useEffect(() => {
        if (!geocoding) return;
        const timer = setInterval(
            () => router.reload({ only: ['locations', 'geocoding'] }),
            3000,
        );
        return () => clearInterval(timer);
    }, [geocoding]);

    const [contact, setContact] = React.useState<ContactFilter>('all');
    const [zones, setZones] = React.useState<string[]>([]);
    const [status, setStatus] = React.useState<'all' | PinsStatus>('all');

    const columns = React.useMemo(() => getColumns(importId), [importId]);

    const importTotal = React.useMemo(
        () =>
            locations.filter((location) => location.import_id === importId)
                .length,
        [locations, importId],
    );

    const importRemaining = React.useMemo(
        () =>
            locations.filter(
                (location) =>
                    location.import_id === importId && !location.verified_at,
            ).length,
        [locations, importId],
    );

    const matchingLocations = React.useMemo(
        () =>
            locations.filter((location) => {
                if (importId && location.import_id !== importId) {
                    return false;
                }
                if (contact === 'needs_contact' && !needsContact(location)) {
                    return false;
                }
                if (
                    zones.length > 0 &&
                    (!location.zone || !zones.includes(location.zone))
                )
                    return false;
                return true;
            }),
        [locations, importId, contact, zones],
    );

    const filteredLocations = React.useMemo(
        () =>
            status === 'all'
                ? matchingLocations
                : matchingLocations.filter(
                      (location) => getPinStatus(location) === status,
                  ),
        [matchingLocations, status],
    );

    const counts = React.useMemo(() => {
        const result: Record<PinsStatus, number> = {
            needs_review: 0,
            verified: 0,
        };
        for (const location of matchingLocations) {
            result[getPinStatus(location)]++;
        }
        return result;
    }, [matchingLocations]);

    const zoneOptions = React.useMemo(() => {
        const result: string[] = [];
        for (const location of locations) {
            if (location.zone && !result.includes(location.zone)) {
                result.push(location.zone);
            }
        }
        return result.sort();
    }, [locations]);

    return (
        <>
            <Head title="Locations" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div>
                    <h1 className="text-2xl font-bold">Customer Locations</h1>
                    <p className="text-muted-foreground">
                        Map pins used for route optimization. Created
                        automatically from the imported address.
                    </p>
                </div>

                {importId &&
                    (importRemaining > 0 ? (
                        <Alert>
                            <MapPin />
                            <AlertTitle>
                                {importRemaining} new locations to check
                            </AlertTitle>
                            <AlertDescription>
                                Open each one, check or add the pin, then Save
                                to verify it.
                            </AlertDescription>
                        </Alert>
                    ) : (
                        <Alert className="border-success/30 bg-success/10 sm:has-[>svg]:grid-cols-[auto_1fr_auto]">
                            <CircleCheck className="text-success" />
                            <AlertTitle className="text-success">
                                {importTotal === 0
                                    ? 'No new locations in this import'
                                    : `All ${importTotal} new locations verified`}
                            </AlertTitle>
                            <AlertDescription>
                                Their pins are verified and will be kept on
                                future imports.
                            </AlertDescription>
                            <div className="col-start-2 mt-2 flex flex-wrap gap-2 sm:col-start-3 sm:row-span-2 sm:row-start-1 sm:mt-0 sm:self-center">
                                <Button
                                    variant="outline"
                                    render={<Link href={ordersIndex()} />}
                                >
                                    Go to Orders
                                </Button>
                                <Button
                                    render={<Link href={createLogsheet()} />}
                                >
                                    Plan Logsheet
                                </Button>
                            </div>
                        </Alert>
                    ))}

                {geocoding > 0 && (
                    <p className="text-sm text-muted-foreground">
                        Finding pins for {geocoding} addresses…
                    </p>
                )}

                <DataTable
                    columns={columns}
                    data={filteredLocations}
                    searchColumn="name"
                    searchPlaceholder="Search locations..."
                    filters={
                        <>
                            <Tabs value={status} onValueChange={setStatus}>
                                <TabsList>
                                    <TabsTrigger value="all">
                                        All
                                        <span className="ml-1 text-muted-foreground">
                                            ({matchingLocations.length})
                                        </span>
                                    </TabsTrigger>
                                    {PIN_STATUSES.map((pinStatus) => (
                                        <TabsTrigger
                                            key={pinStatus}
                                            value={pinStatus}
                                        >
                                            {pinStatusBadge[pinStatus].label}
                                            <span className="ml-1 text-muted-foreground">
                                                ({counts[pinStatus]})
                                            </span>
                                        </TabsTrigger>
                                    ))}
                                </TabsList>
                            </Tabs>

                            {importId && (
                                <Button
                                    variant="secondary"
                                    className={
                                        importRemaining > 0
                                            ? 'bg-warning/10 text-warning-foreground hover:bg-warning/20 dark:bg-warning/15 dark:text-warning'
                                            : 'bg-success/10 text-success hover:bg-success/20'
                                    }
                                    render={<Link href={locationsRoute()} />}
                                >
                                    From this import ({importRemaining})
                                    <X className="ml-2 h-3 w-3" />
                                </Button>
                            )}

                            <ContactFilterMenu
                                value={contact}
                                onChange={setContact}
                            />
                            <ZoneFilterMenu
                                zones={zoneOptions}
                                selected={zones}
                                onChange={setZones}
                            />
                        </>
                    }
                    aside={
                        <LocationsMap
                            locations={filteredLocations}
                            importId={importId}
                            className="lg:w-[30%]"
                        />
                    }
                />
            </div>
        </>
    );
}
