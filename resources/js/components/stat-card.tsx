import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardHeader,
} from '@/components/ui/card';

export function StatCard({
    label,
    value,
    note,
    icon: Icon,
    action,
}: {
    label: string;
    value: string;
    note: string;
    icon: LucideIcon;
    action?: ReactNode;
}) {
    return (
        <Card size="sm">
            <CardHeader>
                <CardDescription>{label}</CardDescription>
                <CardAction>
                    <Icon className="size-5 text-muted-foreground" />
                </CardAction>
            </CardHeader>
            <CardContent>
                <div className="text-3xl font-bold tracking-tight text-foreground tabular-nums">
                    {value}
                </div>
                <CardDescription>{note}</CardDescription>
                {action && <div className="mt-3">{action}</div>}
            </CardContent>
        </Card>
    );
}
