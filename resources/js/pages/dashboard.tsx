import { Head, Link } from '@inertiajs/react';
import { dashboard } from '@/routes';
import { Button } from '@/components/ui/button';
import {
    Plus,
    File,
    ListTodo,
    Package,
    OctagonX,
    ClipboardList,
} from 'lucide-react';
import { create as createLogsheet } from '@/routes/logsheets';
import { importMethod as importOrder } from '@/routes/orders';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardAction,
} from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCaption,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    Empty,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
} from '@/components/ui/empty';
import {
    Map,
    MapTileLayer,
    MapMarker,
    MapMarkerClusterGroup,
} from '@/components/ui/map';

type Logsheet = {
    id: number;
    code: string;
    delivery_date: string;
    batch: string;
    zone: string;
    plate_number: string | null;
    status: string;
    job_completed: number;
    job_count: number;
};

type DashboardProps = {
    name: string;
    day: string;
    date: string;
    jobs_today_count: number;
    new_orders_count: number;
    cancelled_job_count: number;
    need_logsheet_count: number;
    ongoing_logsheets: Logsheet[];
    vehicle_locations: { id: number; lat: number; lng: number }[];
    map_center: { lat: number; lng: number };
};

export default function Dashboard({
    name,
    day,
    date,
    jobs_today_count,
    new_orders_count,
    cancelled_job_count,
    need_logsheet_count,
    ongoing_logsheets,
    vehicle_locations,
    map_center,
}: DashboardProps) {
    const stats = [
        {
            title: 'Jobs Today',
            value: String(jobs_today_count),
            description: `${jobs_today_count} jobs scheduled for delivery today`,
            icon: ListTodo,
        },
        {
            title: 'New Orders',
            value: String(new_orders_count),
            description: `${new_orders_count} new orders`,
            icon: Package,
        },
        {
            title: 'Cancelled Jobs',
            value: String(cancelled_job_count),
            description: `${cancelled_job_count} jobs cancelled`,
            icon: OctagonX,
        },
        {
            title: 'Need Logsheet',
            value: String(need_logsheet_count),
            description: `${need_logsheet_count} orders need logsheet`,
            icon: ClipboardList,
        },
    ];

    return (
        <>
            <Head title="Dashboard" />
            <div className="flex h-full flex-1 flex-col gap-4 overflow-x-auto rounded-xl p-4">
                <div className="flex items-start justify-between gap-4">
                    <div className="grid">
                        <h1 className="text-2xl font-bold">Welcome, {name}</h1>
                        <p className="text-muted-foreground">
                            {day}, {date}
                        </p>
                    </div>

                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            render={<Link href={importOrder()} />}
                        >
                            <File className="size-4" />
                            Import DO Excel
                        </Button>
                        <Button render={<Link href={createLogsheet()} />}>
                            <Plus className="size-4" />
                            Create logsheet
                        </Button>
                    </div>
                </div>
                {/* Cards */}
                <div className="grid grid-cols-4 gap-4">
                    {stats.map(({ title, value, description, icon: Icon }) => (
                        <Card key={title} size="sm">
                            <CardHeader>
                                <CardDescription>{title}</CardDescription>
                                <CardAction>
                                    <Icon className="size-5 text-muted-foreground" />
                                </CardAction>
                            </CardHeader>
                            <CardContent>
                                <div className="text-3xl font-bold tracking-tight text-foreground">
                                    {value}
                                </div>
                                <CardDescription>{description}</CardDescription>
                            </CardContent>
                        </Card>
                    ))}
                </div>
                <div className="grid h-[50vh] grid-cols-2 gap-4">
                    <div className="rounded-xl border">
                        <Table>
                            <TableCaption className="sr-only">
                                Ongoing logsheets
                            </TableCaption>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Logsheet #</TableHead>
                                    <TableHead>Plate No</TableHead>
                                    <TableHead>Zone</TableHead>
                                    <TableHead>Job</TableHead>
                                    <TableHead>Batch</TableHead>
                                    <TableHead>Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {ongoing_logsheets.length > 0 ? (
                                    ongoing_logsheets.map((logsheet) => (
                                        <TableRow key={logsheet.id}>
                                            <TableCell className="font-medium">
                                                {logsheet.code}
                                            </TableCell>
                                            <TableCell>
                                                {logsheet.plate_number ?? '-'}
                                            </TableCell>
                                            <TableCell>
                                                {logsheet.zone}
                                            </TableCell>
                                            <TableCell>
                                                {logsheet.job_completed}/
                                                {logsheet.job_count}
                                            </TableCell>
                                            <TableCell className="capitalize">
                                                {logsheet.batch}
                                            </TableCell>
                                            <TableCell className="capitalize">
                                                {logsheet.status.replace(
                                                    '_',
                                                    ' ',
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={6}>
                                            <Empty>
                                                <EmptyHeader>
                                                    <EmptyMedia variant="icon">
                                                        <ClipboardList />
                                                    </EmptyMedia>
                                                    <EmptyTitle>
                                                        No Ongoing Logsheet
                                                    </EmptyTitle>
                                                    <EmptyDescription>
                                                        Looks like you're all
                                                        caught up!
                                                        <br />
                                                        A new logsheet will
                                                        appear here when it's
                                                        started.
                                                    </EmptyDescription>
                                                </EmptyHeader>
                                            </Empty>
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                    <div className="relative overflow-hidden rounded-xl border">
                        <Map
                            center={map_center}
                            zoom={10}
                            className="h-full w-full"
                        >
                            <MapTileLayer />
                            <MapMarkerClusterGroup>
                                {vehicle_locations.map((v) => (
                                    <MapMarker
                                        key={v.id}
                                        position={{ lat: v.lat, lng: v.lng }}
                                    />
                                ))}
                            </MapMarkerClusterGroup>
                        </Map>
                    </div>
                </div>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};
