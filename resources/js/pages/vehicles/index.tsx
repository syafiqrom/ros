import * as React from 'react';
import { Head } from '@inertiajs/react';
import { columns, type Vehicle } from './columns';
import { DataTable } from '@/components/ui/data-table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { index as vehiclesRoute, create } from '@/routes/vehicles';

VehiclesPage.layout = {
    breadcrumbs: [{ title: 'Vehicles', href: vehiclesRoute() }],
};

export default function VehiclesPage({ vehicles }: { vehicles: Vehicle[] }) {
    const [status, setStatus] = React.useState('all');

    const filteredVehicles = React.useMemo(() => {
        if (status === 'all') return vehicles;
        return vehicles.filter((v) => v.status === status); // adjust to your field name
    }, [vehicles, status]);

    return (
        <>
            <Head title="Vehicles" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <DataTable
                    columns={columns}
                    data={filteredVehicles}
                    filterColumn="plate_number"
                    filterPlaceholder="Search plate numbers..."
                    createHref={create()}
                    createLabel="Add Vehicle"
                    filters={
                        <Tabs value={status} onValueChange={setStatus}>
                            <TabsList>
                                <TabsTrigger value="all">All</TabsTrigger>
                                <TabsTrigger value="available">
                                    Available
                                </TabsTrigger>
                                <TabsTrigger value="unavailable">
                                    Unavailable
                                </TabsTrigger>
                            </TabsList>
                        </Tabs>
                    }
                />
            </div>
        </>
    );
}
