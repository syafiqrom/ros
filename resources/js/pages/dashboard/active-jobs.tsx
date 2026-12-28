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
import { show as showLogsheet } from '@/routes/logsheets';
import { index as activeJobs } from '@/routes/active-jobs';
import { DropStrip, type Drop } from '@/components/drop-strip';

export type ActiveJobsData = {
    logsheets: {
        id: number;
        code: string;
        plate_number: string | null;
        zone: string | null;
        drops: Drop[];
        done: number;
    }[];
    running: number;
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
                        render={<Link href={activeJobs()} />}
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
                                        <DropStrip drops={logsheet.drops} />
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
