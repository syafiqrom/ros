import { Link } from '@inertiajs/react';
import { ArrowUpRight } from 'lucide-react';
import { Badge } from '@/components/reui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { cn } from '@/lib/utils';
import {
    index as logsheetsIndex,
    show as showLogsheet,
} from '@/routes/logsheets';

type DropStatus = 'delivered' | 'failed' | 'cancelled' | 'pending' | 'current';

export type ActiveJobsData = {
    logsheets: {
        id: number;
        code: string;
        plate_number: string | null;
        zone: string | null;
        drops: DropStatus[];
        done: number;
    }[];
    running: number;
};

// Same colours as Today's drops. The drop being delivered now is an outline.
const DROP_STYLES: Record<DropStatus, { label: string; className: string }> = {
    delivered: { label: 'Delivered', className: 'bg-[#3b82f6]' },
    failed: { label: 'Failed', className: 'bg-[#f87171] dark:bg-[#ef4444]' },
    cancelled: { label: 'Cancelled', className: 'bg-[#71717a]' },
    pending: { label: 'Pending', className: 'bg-[#e4e4e7] dark:bg-[#3f3f46]' },
    current: { label: 'In progress', className: 'border-2 border-[#3b82f6]' },
};

const MAX_ROWS = 5;

export function ActiveJobs({
    data,
    className,
}: {
    data: ActiveJobsData;
    className?: string;
}) {
    return (
        <Card className={className}>
            <CardHeader>
                <CardTitle>Active jobs</CardTitle>
                <CardDescription>
                    {data.running} running
                    {data.running > MAX_ROWS && ` · top ${MAX_ROWS}`}
                </CardDescription>
                <CardAction>
                    <Button
                        variant="outline"
                        size="sm"
                        render={<Link href={logsheetsIndex()} />}
                    >
                        <ArrowUpRight />
                        View all
                    </Button>
                </CardAction>
            </CardHeader>
            <CardContent className="px-0">
                {data.logsheets.length === 0 ? (
                    <p className="py-16 text-center text-sm text-muted-foreground">
                        No active logsheets right now.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <ul className="min-w-lg text-sm">
                            {data.logsheets.map((logsheet) => (
                                <li key={logsheet.id} className="border-t">
                                    <Link
                                        href={showLogsheet(logsheet.id)}
                                        className="grid grid-cols-[8rem_5.5rem_3.5rem_1fr_3rem] items-center gap-3 px-6 py-3 hover:bg-muted/50"
                                    >
                                        <span className="font-mono text-xs">
                                            {logsheet.code}
                                        </span>
                                        <span className="font-medium">
                                            {logsheet.plate_number ?? '-'}
                                        </span>
                                        <span>
                                            {logsheet.zone && (
                                                <Badge variant="outline">
                                                    {logsheet.zone}
                                                </Badge>
                                            )}
                                        </span>
                                        {/* One box per drop, in drop order */}
                                        <span className="flex gap-1">
                                            {logsheet.drops.map(
                                                (status, index) => (
                                                    <span
                                                        key={index}
                                                        title={`Drop ${index + 1} · ${DROP_STYLES[status].label}`}
                                                        className={cn(
                                                            'h-2.5 max-w-6 flex-1 rounded-sm',
                                                            DROP_STYLES[status]
                                                                .className,
                                                        )}
                                                    />
                                                ),
                                            )}
                                        </span>
                                        <span className="text-right text-muted-foreground tabular-nums">
                                            {logsheet.done}/
                                            {logsheet.drops.length}
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
