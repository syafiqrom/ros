import * as React from 'react';
import { Head } from '@inertiajs/react';
import {
    columns,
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
import {
    ContactFilterMenu,
    ZoneFilterMenu,
    type ContactFilter,
} from './filters';

LocationsPage.layout = {
    breadcrumbs: [{ title: 'Locations', href: locationsRoute() }],
};

export default function LocationsPage({
    locations,
}: {
    locations: Location[];
}) {
    const [contact, setContact] = React.useState<ContactFilter>('all');
    const [zones, setZones] = React.useState<string[]>([]);
    const [status, setStatus] = React.useState<'all' | PinsStatus>('all');

    const filteredLocations = React.useMemo(
        () =>
            locations.filter((location) => {
                if (status !== 'all' && getPinStatus(location) !== status)
                    return false;
                if (contact === 'needs_contact' && !needsContact(location))
                    return false;
                if (
                    zones.length > 0 &&
                    (!location.zone || !zones.includes(location.zone))
                )
                    return false;
                return true;
            }),
        [locations, status, contact, zones],
    );

    const counts = React.useMemo(() => {
        const result: Record<PinsStatus, number> = {
            needs_review: 0,
            auto_placed: 0,
            verified: 0,
        };
        for (const location of locations) {
            result[getPinStatus(location)]++;
        }
        return result;
    }, [locations]);

    const zoneOptions = React.useMemo(() => {
        const result: string[] = [];
        for (const location of locations) {
            if (location.zone && !zones.includes(location.zone)) {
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
                <div className="grid gap-4 lg:grid-cols-5">
                    <div className="min-w-0 lg:col-span-3">
                        <DataTable
                            columns={columns}
                            data={filteredLocations}
                            filterColumn="name"
                            filterPlaceholder="Search locations..."
                            filters={
                                <>
                                    <Tabs
                                        value={status}
                                        onValueChange={setStatus}
                                    >
                                        <TabsList>
                                            <TabsTrigger value="all">
                                                All
                                            </TabsTrigger>
                                            {PIN_STATUSES.map((pinStatus) => (
                                                <TabsTrigger
                                                    key={pinStatus}
                                                    value={pinStatus}
                                                >
                                                    {
                                                        pinStatusBadge[
                                                            pinStatus
                                                        ].label
                                                    }
                                                    <span className="ml-1 text-muted-foreground">
                                                        ({counts[pinStatus]})
                                                    </span>
                                                </TabsTrigger>
                                            ))}
                                        </TabsList>
                                    </Tabs>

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
                        />
                    </div>

                    <div className="flex min-h-[400px] items-center justify-center rounded-xl border border-dashed text-sm text-muted-foreground lg:col-span-2">
                        Map with verified, auto-placed, and needs-review pins
                    </div>
                </div>
            </div>
        </>
    );
}
