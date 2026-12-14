import { Link } from '@inertiajs/react';
import { Clock, Settings, Smartphone, Warehouse } from 'lucide-react';
import type { PropsWithChildren } from 'react';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn, toUrl } from '@/lib/utils';
import { index as facilitiesIndex } from '@/routes/settings/facilities';
import { edit as batchesEdit } from '@/routes/settings/batches';
import { edit as driverAppEdit } from '@/routes/settings/driver-app';
import { edit as generalEdit } from '@/routes/settings/general';
import type { NavItem } from '@/types';

const settingsNavItems: NavItem[] = [
    { title: 'Facilities', href: facilitiesIndex(), icon: Warehouse },
    { title: 'Batches', href: batchesEdit(), icon: Clock },
    { title: 'Driver App', href: driverAppEdit(), icon: Smartphone },
    { title: 'General', href: generalEdit(), icon: Settings },
    // TODO: Zones
];

export default function SystemSettingsLayout({ children }: PropsWithChildren) {
    const { isCurrentOrParentUrl } = useCurrentUrl();

    return (
        <div className="px-4 py-6">
            <Heading
                title="Settings"
                description="Managers only. Changes apply to logsheets created after you save."
            />

            <div className="flex flex-col lg:flex-row lg:gap-12">
                <aside className="w-full lg:w-48">
                    <nav className="flex flex-col gap-1" aria-label="Settings">
                        {settingsNavItems.map((item) => (
                            <Button
                                key={toUrl(item.href)}
                                size="sm"
                                variant="ghost"
                                render={<Link href={item.href} />}
                                className={cn('w-full justify-start gap-2', {
                                    'bg-muted': isCurrentOrParentUrl(item.href),
                                })}
                            >
                                {item.icon && <item.icon />}
                                {item.title}
                            </Button>
                        ))}
                    </nav>
                </aside>

                <Separator className="my-6 lg:hidden" />

                <div className="min-w-0 flex-1">{children}</div>
            </div>
        </div>
    );
}
