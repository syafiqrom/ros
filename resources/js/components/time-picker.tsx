import { ClockIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';

type TimePickerProps = {
    id?: string;
    value: string; // "HH:mm" or ''
    onChange: (value: string) => void;
    minuteStep?: number;
    invalid?: boolean;
};

export function TimePicker({
    id,
    value,
    onChange,
    minuteStep = 5,
    invalid,
}: TimePickerProps) {
    const [hour, minute] = value ? value.split(':') : ['', ''];

    const hours = Array.from({ length: 24 }, (_, i) =>
        String(i).padStart(2, '0'),
    );
    const minutes = Array.from({ length: 60 / minuteStep }, (_, i) =>
        String(i * minuteStep).padStart(2, '0'),
    );

    function update(nextHour: string, nextMinute: string) {
        onChange(`${nextHour || '00'}:${nextMinute || '00'}`);
    }

    return (
        <Popover>
            <PopoverTrigger
                render={
                    <Button
                        id={id}
                        type="button"
                        variant="outline"
                        aria-invalid={invalid}
                        data-empty={!value}
                        className="w-full justify-between font-normal data-[empty=true]:text-muted-foreground"
                    >
                        {value || <span>Pick a time</span>}
                        <ClockIcon data-icon="inline-end" />
                    </Button>
                }
            />
            <PopoverContent className="w-auto p-2" align="start">
                <div className="flex gap-2">
                    <div className="flex max-h-56 flex-col gap-1 overflow-y-auto pr-1">
                        {hours.map((h) => (
                            <Button
                                key={h}
                                type="button"
                                size="sm"
                                variant={h === hour ? 'default' : 'ghost'}
                                className={cn('w-12')}
                                onClick={() => update(h, minute)}
                            >
                                {h}
                            </Button>
                        ))}
                    </div>
                    <div className="flex max-h-56 flex-col gap-1 overflow-y-auto pr-1">
                        {minutes.map((m) => (
                            <Button
                                key={m}
                                type="button"
                                size="sm"
                                variant={m === minute ? 'default' : 'ghost'}
                                className="w-12"
                                onClick={() => update(hour, m)}
                            >
                                {m}
                            </Button>
                        ))}
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    );
}
