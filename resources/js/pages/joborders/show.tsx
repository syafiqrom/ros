import { Head, Link, router } from '@inertiajs/react';
import * as React from 'react';
import { format, parseISO } from 'date-fns';
import {
    ArrowLeft,
    CircleCheck,
    CircleX,
    ClipboardList,
    FileText,
    Play,
    Upload,
    X,
    type LucideIcon,
} from 'lucide-react';
import { Badge } from '@/components/reui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardAction,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Attachment,
    AttachmentAction,
    AttachmentActions,
    AttachmentContent,
    AttachmentDescription,
    AttachmentMedia,
    AttachmentTitle,
    AttachmentTrigger,
} from '@/components/ui/attachment';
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
import {
    destroy as destroyAttachment,
    show as showAttachment,
    store as storeAttachment,
} from '@/routes/joborders/attachments';
import {
    formatTime,
    jobStatusBadge,
    type JobOrder,
} from '@/pages/logsheets/columns-job';
import {
    index as logsheetsIndex,
    show as showLogsheet,
} from '@/routes/logsheets';
import { index as jobordersIndex } from '@/routes/joborders';

type ProofAttachment = {
    id: number;
    original_filename: string;
    mime_type: string;
    size: number;
    created_at: string;
    uploader: { id: number; name: string } | null;
    uploader_vehicle: { id: number; plate_number: string } | null;
};

type JobOrderDetail = JobOrder & { attachments: ProofAttachment[] };
const ACCEPTED_FILES = '.jpg,.jpeg,.png,.webp,.pdf';

export default function ShowJobOrder({
    joborder,
    canManageDeliveries,
    from,
}: {
    joborder: JobOrderDetail;
    canManageDeliveries: boolean;
    from: 'jobs' | 'logsheet';
}) {
    const status = jobStatusBadge[joborder.status];
    const order = joborder.order;
    const logsheet = joborder.logsheet;
    const isProblem =
        joborder.status === 'failed' || joborder.status === 'cancelled';

    const fileInput = React.useRef<HTMLInputElement>(null);
    const [uploading, setUploading] = React.useState(false);
    const [uploadError, setUploadError] = React.useState<string | null>(null);
    const [toRemove, setToRemove] = React.useState<ProofAttachment | null>(
        null,
    );

    function upload(event: React.ChangeEvent<HTMLInputElement>) {
        const files = Array.from(event.target.files ?? []);
        if (files.length === 0) return;

        router.post(
            storeAttachment(joborder.id).url,
            { files },
            {
                forceFormData: true,
                preserveScroll: true,
                onStart: () => {
                    setUploading(true);
                    setUploadError(null);
                },
                onError: (errors) =>
                    setUploadError(
                        Object.values(errors)[0] ?? 'Upload failed.',
                    ),
                onFinish: () => {
                    setUploading(false);
                    event.target.value = '';
                },
            },
        );
    }

    function confirmRemove() {
        if (!toRemove) return;

        router.delete(
            destroyAttachment({
                joborder: joborder.id,
                attachment: toRemove.id,
            }).url,
            {
                preserveScroll: true,
                onFinish: () => setToRemove(null),
            },
        );
    }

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
    for (const attachment of joborder.attachments) {
        activity.push({
            label: `Proof uploaded by ${attachment.uploader?.name ?? attachment.uploader_vehicle?.plate_number ?? 'unknown'}`,
            time: format(parseISO(attachment.created_at), 'd MMM · HH:mm'),
            icon: Upload,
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
                                    from === 'jobs'
                                        ? jobordersIndex()
                                        : logsheet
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

                        {/* Proof of delivery */}
                        <Card size="sm">
                            <CardHeader>
                                <CardTitle>
                                    Proof of delivery (
                                    {joborder.attachments.length})
                                </CardTitle>
                                {canManageDeliveries && (
                                    <CardAction>
                                        <input
                                            ref={fileInput}
                                            type="file"
                                            multiple
                                            accept={ACCEPTED_FILES}
                                            className="hidden"
                                            onChange={upload}
                                        />
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            disabled={uploading}
                                            onClick={() =>
                                                fileInput.current?.click()
                                            }
                                        >
                                            <Upload />
                                            {uploading
                                                ? 'Uploading...'
                                                : 'Upload'}
                                        </Button>
                                    </CardAction>
                                )}
                            </CardHeader>
                            <CardContent className="flex flex-col gap-3">
                                {uploadError && (
                                    <p className="text-sm text-destructive">
                                        {uploadError}
                                    </p>
                                )}

                                {joborder.attachments.length === 0 ? (
                                    <div className="flex min-h-40 items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">
                                        No proof uploaded yet
                                    </div>
                                ) : (
                                    <div className="flex flex-wrap gap-3">
                                        {joborder.attachments.map(
                                            (attachment) => {
                                                const url = showAttachment({
                                                    joborder: joborder.id,
                                                    attachment: attachment.id,
                                                }).url;
                                                const isImage =
                                                    attachment.mime_type.startsWith(
                                                        'image/',
                                                    );

                                                return (
                                                    <Attachment
                                                        key={attachment.id}
                                                        orientation="vertical"
                                                        className="w-36 has-data-[slot=attachment-content]:w-36"
                                                    >
                                                        <AttachmentMedia
                                                            variant={
                                                                isImage
                                                                    ? 'image'
                                                                    : 'icon'
                                                            }
                                                        >
                                                            {isImage ? (
                                                                <img
                                                                    src={url}
                                                                    alt={
                                                                        attachment.original_filename
                                                                    }
                                                                />
                                                            ) : (
                                                                <FileText />
                                                            )}
                                                        </AttachmentMedia>
                                                        <AttachmentContent>
                                                            <AttachmentTitle>
                                                                {
                                                                    attachment.original_filename
                                                                }
                                                            </AttachmentTitle>
                                                            <AttachmentDescription>
                                                                {formatBytes(
                                                                    attachment.size,
                                                                )}
                                                            </AttachmentDescription>
                                                        </AttachmentContent>
                                                        <AttachmentTrigger
                                                            render={
                                                                <a
                                                                    href={url}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                />
                                                            }
                                                            aria-label={
                                                                'Open ${attachment.orginal_filename}'
                                                            }
                                                        />
                                                        {canManageDeliveries && (
                                                            <AttachmentActions>
                                                                <AttachmentAction
                                                                    variant="secondary"
                                                                    aria-label={
                                                                        'Remove ${attachment.original_filename}'
                                                                    }
                                                                    onClick={() =>
                                                                        setToRemove(
                                                                            attachment,
                                                                        )
                                                                    }
                                                                >
                                                                    <X />
                                                                </AttachmentAction>
                                                            </AttachmentActions>
                                                        )}
                                                    </Attachment>
                                                );
                                            },
                                        )}
                                    </div>
                                )}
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
                                        {joborder.failed_reason &&
                                            !joborder.failed_reason
                                                .is_other && (
                                                <p className="mt-1">
                                                    {
                                                        joborder.failed_reason
                                                            .label
                                                    }
                                                </p>
                                            )}
                                        {joborder.other_reason && (
                                            <p className="mt-1">
                                                "{joborder.other_reason}"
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
                                {activity.map(
                                    ({ label, time, icon: Icon }, index) => (
                                        <div
                                            key={index}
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
                                    ),
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>

            <AlertDialog
                open={toRemove !== null}
                onOpenChange={(open) => {
                    if (!open) setToRemove(null);
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Remove proof of delivery?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            "{toRemove?.original_filename}" will be permanently
                            deleted. This can't be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            variant="destructive"
                            onClick={confirmRemove}
                        >
                            Remove
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

ShowJobOrder.layout = (props: {
    joborder: JobOrderDetail;
    from: 'jobs' | 'logsheet';
}) => ({
    breadcrumbs:
        props.from === 'jobs'
            ? [
                  { title: 'Jobs', href: jobordersIndex() },
                  { title: `DO ${props.joborder.vbeln}`, href: '#' },
              ]
            : [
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

function formatBytes(bytes: number): string {
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
