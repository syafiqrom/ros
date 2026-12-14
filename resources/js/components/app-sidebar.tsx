import { usePage, Link } from '@inertiajs/react';
import {
    ChartColumn,
    ClipboardList,
    LayoutGrid,
    ListChecks,
    MapPin,
    Package,
    Settings,
    Truck,
    Users,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import { index as vehicles } from '@/routes/vehicles';
import { index as users } from '@/routes/users';
import { index as orders } from '@/routes/orders';
import { index as logsheets } from '@/routes/logsheets';
import { index as joborders } from '@/routes/joborders';
import { index as locations } from '@/routes/locations';
import { index as facilities } from '@/routes/settings/facilities';
import { deliveryPerformance } from '@/routes/reports';
import type { NavSection } from '@/types';

const navSections: NavSection[] = [
    {
        label: 'Operations',
        items: [
            { title: 'Dashboard', href: dashboard(), icon: LayoutGrid },
            {
                title: 'Orders',
                href: orders(),
                icon: Package,
                badgeKey: 'orders',
                badgeVariant: 'neutral',
            },
            { title: 'Logsheets', href: logsheets(), icon: ClipboardList },
            { title: 'Jobs', href: joborders(), icon: ListChecks },
            // TODO: Live tracking (Radar icon, badgeVariant 'success' for "x live")
        ],
    },
    {
        label: 'Insights',
        items: [
            {
                title: 'Reports',
                href: deliveryPerformance(),
                icon: ChartColumn,
                managerOnly: true,
            },
        ],
    },
    {
        label: 'Manage',
        items: [
            { title: 'Trucks', href: vehicles(), icon: Truck },
            {
                title: 'Locations',
                href: locations(),
                icon: MapPin,
                badgeKey: 'locations',
                badgeVariant: 'warning',
            },
            {
                title: 'Users',
                href: users(),
                icon: Users,
                managerOnly: true,
            },
            {
                title: 'Settings',
                href: facilities(),
                icon: Settings,
                managerOnly: true,
            },
            // TODO: Settings (Settings icon)
        ],
    },
];

export function AppSidebar() {
    const { auth } = usePage().props;
    const isManager = auth.user.role === 'manager';

    const sections = navSections
        .map((section) => ({
            ...section,
            items: section.items.filter(
                (item) => !item.managerOnly || isManager,
            ),
        }))
        .filter((section) => section.items.length > 0);

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            size="lg"
                            render={<Link href={dashboard()} prefetch />}
                        >
                            <AppLogo />
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain sections={sections} />
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
