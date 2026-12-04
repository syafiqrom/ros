import { usePage, Link } from '@inertiajs/react';
import {
    BookOpen,
    FolderGit2,
    LayoutGrid,
    Users,
    Truck,
    Package,
    Sheet,
    ListCheck,
    MapPinned,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavFooter } from '@/components/nav-footer';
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
import type { NavItem } from '@/types';

const mainNavItems: NavItem[] = [
    {
        title: 'Dashboard',
        href: dashboard(),
        icon: LayoutGrid,
    },
    {
        title: 'Order',
        href: orders(),
        icon: Package,
    },
    {
        title: 'Logsheet',
        href: logsheets(),
        icon: Sheet,
    },
    {
        title: 'Jobs',
        href: joborders(),
        icon: ListCheck,
    },
    {
        title: 'Trucks',
        href: vehicles(),
        icon: Truck,
    },
    {
        title: 'Locations',
        href: locations(),
        icon: MapPinned,
        badgeKey: 'locations',
    },
];

const managerNavItems: NavItem[] = [
    {
        title: 'Users',
        href: users(),
        icon: Users,
    },
];

const footerNavItems: NavItem[] = [
    {
        title: 'Repository',
        href: 'https://github.com/laravel/react-starter-kit',
        icon: FolderGit2,
    },
    {
        title: 'Documentation',
        href: 'https://laravel.com/docs/starter-kits#react',
        icon: BookOpen,
    },
];

export function AppSidebar() {
    const { auth } = usePage().props;
    const isManager = auth.user.role === 'manager';

    const navItems = isManager
        ? [...mainNavItems, ...managerNavItems]
        : mainNavItems;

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
                <NavMain items={navItems} />
            </SidebarContent>

            <SidebarFooter>
                <NavFooter items={footerNavItems} className="mt-auto" />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
