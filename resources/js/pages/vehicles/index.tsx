import * as React from 'react';
import { Head, Link } from '@inertiajs/react';
import { columns, type Vehicle } from './columns';
import { DataTable } from '@/components/ui/data-table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { index as vehiclesRoute, create } from '@/routes/vehicles';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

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
                <div className="flex items-start justify-between gap-4">
                    <div className="grid">
                        <h1 className="text-2xl font-bold">Vehicles</h1>
                        <p className="text-muted-foreground">
                            Manage all trucks and their statuses.
                        </p>
                    </div>

                    <Button render={<Link href={create()} />}>
                        <Plus className="size-4" />
                        Create Truck
                    </Button>
                </div>

                <DataTable
                    columns={columns}
                    data={filteredVehicles}
                    searchColumn="plate_number"
                    searchPlaceholder="Search plate numbers..."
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
