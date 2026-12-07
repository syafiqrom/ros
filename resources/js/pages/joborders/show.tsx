import { Head, Link } from '@inertiajs/react';
import { format, parseISO } from 'date-fns';
import {
    ArrowLeft,
    CircleCheck,
    CircleX,
    ClipboardList,
    Play,
    type LucideIcon,
} from 'lucide-react';
import { Badge } from '@/components/reui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    formatTime,
    jobStatusBadge,
    type JobOrder,
} from '@/pages/logsheets/columns-job';
import {
    index as logsheetsIndex,
    show as showLogsheet,
} from '@/routes/logsheets';

export default function ShowJobOrder({ joborder }: { joborder: JobOrder }) {
    const status = jobStatusBadge[joborder.status];
    const order = joborder.order;
    const logsheet = joborder.logsheet;
    const isProblem =
        joborder.status === 'failed' || joborder.status === 'cancelled';

    const activity: { label: string; time: string; icon: LucideIcon }[] = [
        {
            label: logsheet ? `Added to ${logsheet.code}` : 'Added to logsheet',
            time: format(parseISO(joborder.created_at), 'd MMM · HH:mm'),
            icon: ClipboardList,
        },
    ];
    // TODO: add "Route optimized" once route optimization saves a timestamp
    if (joborder.start_time) {
        activity.push({
            label: 'Started job',
            time: formatTime(joborder.start_time),
            icon: Play,
        });
    }
    if (joborder.end_time) {
        activity.push({
            label: `Marked ${status.label.toLowerCase()}`,
            time: formatTime(joborder.end_time),
            icon: joborder.status === 'delivered' ? CircleCheck : CircleX,
        });
    }

    return (
        <>
            <Head title={`Job ${joborder.vbeln}`} />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                {/* Header */}
                <div className="flex items-start gap-3">
                    <Button
                        variant="outline"
                        size="icon"
                        render={
                            <Link
                                href={
                                    logsheet
                                        ? showLogsheet(logsheet.id)
                                        : logsheetsIndex()
                                }
                            />
                        }
                    >
                        <ArrowLeft />
                    </Button>
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-2xl font-bold">
                                {order?.name}
                            </h1>
                            <Badge variant={status.variant}>
                                {status.label}
                            </Badge>
                        </div>
                        <p className="font-mono text-sm text-muted-foreground">
                            DO {joborder.vbeln}
                        </p>
                    </div>
                </div>

                <div className="grid items-start gap-4 lg:grid-cols-3">
                    {/* ── Left column (2/3) ── */}
                    <div className="flex flex-col gap-4 lg:col-span-2">
                        {/* Delivery */}
                        <Card size="sm">
                            <CardHeader>
                                <CardTitle>Delivery</CardTitle>
                            </CardHeader>
                            <CardContent className="flex flex-col gap-4">
                                <Detail label="Address">
                                    {[order?.addr1, order?.addr2, order?.city]
                                        .filter(Boolean)
                                        .join(' ')}
                                </Detail>
                                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                                    <Detail label="Zone · Volume">
                                        <Badge variant="outline">
                                            {order?.tzone}
                                        </Badge>{' '}
                                        {joborder.volume ?? '—'} m³
                                    </Detail>
                                    <Detail label="Started">
                                        {formatTime(joborder.start_time)}
                                    </Detail>
                                    <Detail label="Finished">
                                        {formatTime(joborder.end_time)}
                                    </Detail>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Proof of delivery: filled in Step 7 */}
                        <Card size="sm">
                            <CardHeader>
                                <CardTitle>Proof of delivery</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="flex min-h-40 items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">
                                    No proof uploaded yet
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* ── Right column (1/3) ── */}
                    <div className="flex flex-col gap-4">
                        {/* Status */}
                        <Card size="sm">
                            <CardHeader>
                                <CardTitle>Status</CardTitle>
                            </CardHeader>
                            <CardContent className="flex flex-col gap-3">
                                <Badge variant={status.variant} size="lg">
                                    {status.label}
                                </Badge>

                                {joborder.status === 'delivered' && (
                                    <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-success">
                                        <CircleCheck className="size-4" />
                                        Delivered by{' '}
                                        {logsheet?.vehicle?.plate_number ??
                                            'truck'}
                                    </div>
                                )}

                                {isProblem && (
                                    <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-destructive">
                                        <p className="flex items-center gap-2 font-medium">
                                            <CircleX className="size-4" />
                                            {joborder.status === 'failed'
                                                ? 'Failure details'
                                                : 'Cancellation details'}
                                        </p>
                                        {joborder.reason && (
                                            <p className="mt-1">
                                                "{joborder.reason}"
                                            </p>
                                        )}
                                    </div>
                                )}
                                {/* TODO: Cancel order button (planner and manager only) */}
                            </CardContent>
                        </Card>

                        {/* Logsheet */}
                        {logsheet && (
                            <Card size="sm">
                                <CardHeader>
                                    <CardTitle>Logsheet</CardTitle>
                                </CardHeader>
                                <CardContent className="flex flex-col gap-4">
                                    <Link
                                        href={showLogsheet(logsheet.id)}
                                        className="font-medium hover:underline"
                                    >
                                        {logsheet.code}
                                    </Link>
                                    {logsheet.delivery_date && (
                                        <Detail label="Date · Batch">
                                            {format(
                                                parseISO(
                                                    logsheet.delivery_date,
                                                ),
                                                'EEE, d MMM yyyy',
                                            )}{' '}
                                            ·{' '}
                                            <span className="capitalize">
                                                {logsheet.batch}
                                            </span>
                                        </Detail>
                                    )}
                                    <Detail label="Truck">
                                        {logsheet.vehicle?.plate_number ??
                                            'No truck'}
                                    </Detail>
                                </CardContent>
                            </Card>
                        )}

                        {/* Activity */}
                        <Card size="sm">
                            <CardHeader>
                                <CardTitle>Activity</CardTitle>
                            </CardHeader>
                            <CardContent className="flex flex-col gap-3">
                                {activity.map(({ label, time, icon: Icon }) => (
                                    <div
                                        key={label}
                                        className="flex items-start gap-3"
                                    >
                                        <div className="flex size-8 shrink-0 items-center justify-center rounded-full border">
                                            <Icon className="size-4 text-muted-foreground" />
                                        </div>
                                        <div>
                                            <p>{label}</p>
                                            <p className="text-xs text-muted-foreground">
                                                {time}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </>
    );
}

ShowJobOrder.layout = (props: { joborder: JobOrder }) => ({
    breadcrumbs: [
        { title: 'Logsheets', href: logsheetsIndex() },
        ...(props.joborder.logsheet
            ? [
                  {
                      title: props.joborder.logsheet.code,
                      href: showLogsheet(props.joborder.logsheet.id),
                  },
              ]
            : []),
        { title: `DO ${props.joborder.vbeln}`, href: '#' },
    ],
});

function Detail({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) {
    return (
        <div>
            <p className="text-xs text-muted-foreground">{label}</p>
            <div>{children}</div>
        </div>
    );
}
