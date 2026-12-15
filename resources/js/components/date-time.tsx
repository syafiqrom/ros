import { useEffect, useState } from 'react';

export function DateTime() {
    const [now, setNow] = useState<Date | null>(null);

    useEffect(() => {
        setNow(new Date());
        const timer = setInterval(() => setNow(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    if (!now) return null;

    return (
        <div className="flex flex-col items-end text-xs leading-tight text-muted-foreground md:flex-row md:items-center md:gap-2 md:text-sm">
            <span>
                {now.toLocaleDateString('en-MY', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                })}
            </span>
            <span className="hidden md:inline">•</span>
            <span className="font-medium text-foreground tabular-nums">
                {now.toLocaleTimeString('en-MY', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                })}
            </span>
        </div>
    );
}
