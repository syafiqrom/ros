import { Link, usePage } from '@inertiajs/react';
import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuBadge,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import type { NavBadgeVariant, NavSection } from '@/types';

const badgeClass: Record<NavBadgeVariant, string> = {
    neutral: 'text-muted-foreground',
    warning:
        'bg-warning/10 text-warning-foreground dark:bg-warning/15 dark:text-warning',
    success: 'bg-success/10 text-success',
};

export function NavMain({ sections }: { sections: NavSection[] }) {
    const { isCurrentOrParentUrl } = useCurrentUrl();
    const { navBadges } = usePage().props;

    return (
        <>
            {sections.map((section) => (
                <SidebarGroup key={section.label} className="px-2 py-0">
                    <SidebarGroupLabel>{section.label}</SidebarGroupLabel>
                    <SidebarMenu>
                        {section.items.map((item) => (
                            <SidebarMenuItem key={item.title}>
                                <SidebarMenuButton
                                    render={<Link href={item.href} prefetch />}
                                    isActive={isCurrentOrParentUrl(item.href)}
                                    tooltip={{ children: item.title }}
                                >
                                    {item.icon && <item.icon />}
                                    <span>{item.title}</span>
                                </SidebarMenuButton>
                                {item.badgeKey &&
                                    navBadges[item.badgeKey] > 0 && (
                                        <SidebarMenuBadge
                                            className={
                                                badgeClass[
                                                    item.badgeVariant ??
                                                        'neutral'
                                                ]
                                            }
                                        >
                                            {navBadges[item.badgeKey]}
                                        </SidebarMenuBadge>
                                    )}
                            </SidebarMenuItem>
                        ))}
                    </SidebarMenu>
                </SidebarGroup>
            ))}
        </>
    );
}
