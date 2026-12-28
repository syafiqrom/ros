import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

export type DropStatus =
    | 'delivered'
    | 'failed'
    | 'cancelled'
    | 'current'
    | 'pending';

export type Drop = {
    status: DropStatus;
    customer: string | null;
    reason: string | null;
    time: string | null;
};

// Same colours as Today's drops. The drop being delivered now is an outline.
// Key order = legend order.
export const DROP_STYLES: Record<
    DropStatus,
    { label: string; className: string }
> = {
    delivered: { label: 'Delivered', className: 'bg-[#3b82f6]' },
    failed: { label: 'Failed', className: 'bg-[#f87171] dark:bg-[#ef4444]' },
    cancelled: { label: 'Cancelled', className: 'bg-[#71717a]' },
    current: { label: 'Current drop', className: 'border-2 border-[#3b82f6]' },
    pending: { label: 'Not yet', className: 'bg-[#e4e4e7] dark:bg-[#3f3f46]' },
};

/** One box per drop in route order. Hover a box to see the customer and result. */
export function DropStrip({
    drops,
    className,
}: {
    drops: Drop[];
    className?: string;
}) {
    return (
        <span className={cn('flex gap-1', className)}>
            {drops.map((drop, index) => (
                <Tooltip key={index}>
                    <TooltipTrigger
                        render={<span />}
                        className={cn(
                            'h-2.5 max-w-6 flex-1 rounded-sm',
                            DROP_STYLES[drop.status].className,
                        )}
                    />
                    <TooltipContent>
                        <span className="grid">
                            <span className="font-medium">
                                Drop {index + 1} · {drop.customer ?? '-'}
                            </span>
                            <span className="opacity-70">
                                {[
                                    DROP_STYLES[drop.status].label,
                                    drop.reason,
                                    drop.time,
                                ]
                                    .filter(Boolean)
                                    .join(' · ')}
                            </span>
                        </span>
                    </TooltipContent>
                </Tooltip>
            ))}
        </span>
    );
}

/** Colour key for the strip, e.g. in a card header. */
export function DropLegend({ className }: { className?: string }) {
    return (
        <span
            className={cn(
                'flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground',
                className,
            )}
        >
            {Object.values(DROP_STYLES).map((style) => (
                <span key={style.label} className="flex items-center gap-1.5">
                    <span
                        className={cn('size-2.5 rounded-sm', style.className)}
                    />
                    {style.label}
                </span>
            ))}
        </span>
    );
}
