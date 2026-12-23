import { Head, Link } from '@inertiajs/react';
import { dashboard } from '@/routes';
import { Button } from '@/components/ui/button';
import {
    Plus,
    File,
    ListTodo,
    CircleX,
    ClipboardList,
    MapPin,
} from 'lucide-react';
import { create as createLogsheet } from '@/routes/logsheets';
import { importMethod as importOrder } from '@/routes/orders';
import { StatCard } from '@/components/stat-card';
import { TodaysDrops } from './dashboard/todays-drops';
import { TruckLoad, type TruckLoadData } from './dashboard/truck-load';
import { DeliveriesByDay, type DayRow } from './dashboard/deliveries-by-day';
import { ActiveJobs, type ActiveJobsData } from './dashboard/active-jobs';

type TodayStats = {
    jobs: {
        delivered: number;
        failed: number;
        cancelled: number;
        pending: number;
    };
    top_failed_reason: string | null;
    need_logsheet: number;
    pins_to_review: number;
};

type DashboardProps = {
    name: string;
    day: string;
    date: string;
    today: TodayStats;
    truck_load: TruckLoadData;
    deliveries_by_day: DayRow[];
    active_jobs: ActiveJobsData;
};

export default function Dashboard({
    name,
    day,
    date,
    today,
    truck_load,
    deliveries_by_day,
    active_jobs,
}: DashboardProps) {
    const { jobs } = today;
    const jobsTotal =
        jobs.delivered + jobs.failed + jobs.cancelled + jobs.pending;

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
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                        label="Jobs today"
                        value={jobsTotal.toLocaleString()}
                        note={`${jobs.delivered} delivered · ${jobs.pending} pending`}
                        icon={ListTodo}
                    />
                    <StatCard
                        label="Failed today"
                        value={jobs.failed.toLocaleString()}
                        note={
                            today.top_failed_reason
                                ? `Top reason: ${today.top_failed_reason}`
                                : 'No failures today'
                        }
                        icon={CircleX}
                    />
                    <StatCard
                        label="Need logsheet"
                        value={today.need_logsheet.toLocaleString()}
                        note="Orders not on a logsheet yet"
                        icon={ClipboardList}
                    />
                    <StatCard
                        label="Pins need review"
                        value={today.pins_to_review.toLocaleString()}
                        note="Not checked by a planner yet"
                        icon={MapPin}
                    />
                </div>
                {/* Active jobs | Today's drops */}
                <div className="grid gap-4 lg:grid-cols-5">
                    <ActiveJobs data={active_jobs} className="lg:col-span-3" />
                    <TodaysDrops jobs={today.jobs} className="lg:col-span-2" />
                </div>

                {/* Truck load | Deliveries by hour */}
                <div className="grid gap-4 lg:grid-cols-5">
                    <TruckLoad data={truck_load} className="lg:col-span-3" />
                    <DeliveriesByDay
                        days={deliveries_by_day}
                        className="lg:col-span-2"
                    />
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
