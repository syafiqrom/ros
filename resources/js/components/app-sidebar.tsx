import { Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import {
    ChartColumn,
    ClipboardList,
    LayoutGrid,
    ListChecks,
    MapPin,
    Package,
    Route,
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
import { FileDropzone } from '@/components/file-dropzone';
import { dashboard } from '@/routes';
import { index as activeJobs } from '@/routes/active-jobs';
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
            { title: 'Active jobs', href: activeJobs(), icon: Route },
            { title: 'Jobs', href: joborders(), icon: ListChecks },
            // TODO: Live tracking (Radar icon, badgeVariant 'success' for "x live")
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
                title: 'Reports',
                href: deliveryPerformance(),
                icon: ChartColumn,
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

    const [file, setFile] = useState<File | null>(null);
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState<string>();

    function handleFile(f: File | null) {
        setError(undefined);
        setFile(f);
    }

    function handleContinue() {
        if (!file) return;

        router.post(
            '/orders/import/preview',
            { file },
            {
                forceFormData: true,
                onStart: () => setProcessing(true),
                onSuccess: () => setFile(null),
                onError: (errors) => setError(errors.file),
                onFinish: () => setProcessing(false),
            },
        );
    }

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
                <div className="mt-auto p-2 group-data-[collapsible=icon]:hidden">
                    <FileDropzone
                        className="h-38 bg-background p-2 dark:bg-muted"
                        file={file}
                        onChange={handleFile}
                        onContinue={handleContinue}
                        error={error}
                        processing={processing}
                    />
                </div>
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
