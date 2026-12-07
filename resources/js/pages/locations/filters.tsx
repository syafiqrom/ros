import { ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export type ContactFilter = 'all' | 'needs_contact';

const contactOptions: Record<ContactFilter, string> = {
    all: 'All contacts',
    needs_contact: 'Needs contact',
};

export function ContactFilterMenu({
    value,
    onChange,
}: {
    value: ContactFilter;
    onChange: (value: ContactFilter) => void;
}) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" />}>
                {contactOptions[value]}
                <ChevronDown />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
                <DropdownMenuRadioGroup
                    value={value}
                    onValueChange={(next) => onChange(next as ContactFilter)}
                >
                    {(Object.keys(contactOptions) as ContactFilter[]).map(
                        (option) => (
                            <DropdownMenuRadioItem key={option} value={option}>
                                {contactOptions[option]}
                            </DropdownMenuRadioItem>
                        ),
                    )}
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

export function ZoneFilterMenu({
    zones,
    selected,
    onChange,
}: {
    zones: string[];
    selected: string[];
    onChange: (selected: string[]) => void;
}) {
    const toggle = (zone: string, checked: boolean) =>
        onChange(
            checked ? [...selected, zone] : selected.filter((z) => z !== zone),
        );

    const label =
        selected.length === 0
            ? 'All zones'
            : selected.length === 1
              ? selected[0]
              : `${selected.length} zones`;

    return (
        <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" />}>
                {label}
                <ChevronDown />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
                {zones.map((zone) => (
                    <DropdownMenuCheckboxItem
                        key={zone}
                        checked={selected.includes(zone)}
                        onCheckedChange={(checked) => toggle(zone, !!checked)}
                    >
                        {zone}
                    </DropdownMenuCheckboxItem>
                ))}
                {selected.length > 0 && (
                    <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => onChange([])}>
                            Clear
                        </DropdownMenuItem>
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
