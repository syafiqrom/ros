const parse = (value: string | null | undefined) => {
    if (!value) return null;
    const date = new Date(value);
    return isNaN(date.getTime()) ? null : date;
};

// dd/mm/yyyy format
export function formatDate(value: string | null | undefined): string {
    const date = parse(value);
    if (!date) return '-';

    return date.toLocaleDateString('en-MY', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

// dd/mm/yyyy - hh:mm AM/PM format
export function formatDateTime(value: string | null | undefined): string {
    const date = parse(value);
    if (!date) return '-';

    return date.toLocaleString('en-MY', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Kuala_Lumpur',
    });
}

// HH:mm (24-hour) format
export function formatTime(value: string | null | undefined): string {
    if (!value) return '-';

    // Plain time string from a TIME column: "HH:mm" or "HH:mm:ss"
    const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(value);
    if (match) {
        return `${match[1].padStart(2, '0')}:${match[2]}`;
    }

    // Full datetime string (e.g. ISO timestamp)
    const date = parse(value);
    if (!date) return '-';

    return date.toLocaleTimeString('en-MY', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: 'Asia/Kuala_Lumpur',
    });
}
