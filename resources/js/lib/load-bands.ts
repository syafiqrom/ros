export const LOAD_BANDS = {
    low: {
        label: 'Under 50%',
        dot: 'bg-[#71717a]',
        bar: '**:data-[slot=progress-indicator]:bg-[#71717a]',
    },
    medium: {
        label: '50–80%',
        dot: 'bg-[#93c5fd]',
        bar: '**:data-[slot=progress-indicator]:bg-[#93c5fd]',
    },
    high: {
        label: '81–100%',
        dot: 'bg-[#3b82f6]',
        bar: '**:data-[slot=progress-indicator]:bg-[#3b82f6]',
    },
    over: {
        label: 'Over 100%',
        dot: 'bg-[#f87171] dark:bg-[#ef4444]',
        bar: '**:data-[slot=progress-indicator]:bg-[#f87171] dark:**:data-[slot=progress-indicator]:bg-[#ef4444]',
    },
};

export function loadBand(load: number | null) {
    const value = load ?? 0;

    if (value > 100) return LOAD_BANDS.over;
    if (value > 80) return LOAD_BANDS.high;
    if (value >= 50) return LOAD_BANDS.medium;

    return LOAD_BANDS.low;
}
