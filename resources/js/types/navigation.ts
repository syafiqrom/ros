import type { InertiaLinkProps } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';

export type NavBadgeVariant = 'neutral' | 'warning' | 'success';

export type BreadcrumbItem = {
    title: string;
    href: NonNullable<InertiaLinkProps['href']>;
};

export type NavItem = {
    title: string;
    href: NonNullable<InertiaLinkProps['href']>;
    icon?: LucideIcon | null;
    isActive?: boolean;
    badgeKey?: string;
    badgeVariant?: NavBadgeVariant;
    managerOnly?: boolean;
};

export type NavSection = {
    label: string;
    items: NavItem[];
};
