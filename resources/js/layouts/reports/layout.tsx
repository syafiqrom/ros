import { router, usePage } from '@inertiajs/react';
import { Printer } from 'lucide-react';
import type { PropsWithChildren } from 'react';
import { filterQuery, ReportFilters } from '@/components/report-filters';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { deliveryPerformance, failedDeliveries } from '@/routes/reports';
import type { ReportFilterOptions } from '@/types';

const reportTabs: { value: string; label: string; url: string | null }[] = [
    {
        value: 'delivery-performance',
        label: 'Delivery performance',
        url: deliveryPerformance().url,
    },
    {
        value: 'failed-deliveries',
        label: 'Failed deliveries',
        url: failedDeliveries().url,
    },
    { value: 'truck-utilisation', label: 'Truck utilisation', url: null },
    { value: 'logsheet-history', label: 'Logsheet history', url: null },
];

export default function ReportsLayout({ children }: PropsWithChildren) {
    const { props } = usePage<ReportFilterOptions>();
    const { currentUrl } = useCurrentUrl();

    const activeTab =
        reportTabs.find((tab) => tab.url === currentUrl)?.value ?? null;

    function openTab(value: string) {
        const tab = reportTabs.find((t) => t.value === value);

        if (tab?.url) {
            router.get(tab.url, filterQuery(props.filters));
        }
    }

    return (
        <div className="flex flex-col gap-4 p-4">
            {/* Header */}
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold">Reports</h1>
                    <p className="text-sm text-muted-foreground">
                        Based on finished jobs (delivered, failed or cancelled).
                    </p>
                </div>
                <Button variant="outline" onClick={() => window.print()}>
                    <Printer />
                    Print
                </Button>
            </div>

            {/* Tabs + filters */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Tabs
                    value={activeTab}
                    onValueChange={(value) => openTab(String(value))}
                >
                    <TabsList className="max-w-full overflow-x-auto">
                        {reportTabs.map((tab) => (
                            <TabsTrigger
                                key={tab.value}
                                value={tab.value}
                                disabled={!tab.url}
                            >
                                {tab.label}
                            </TabsTrigger>
                        ))}
                    </TabsList>
                </Tabs>

                <ReportFilters
                    url={currentUrl}
                    filters={props.filters}
                    vehicles={props.vehicles}
                    zones={props.zones}
                    maxDays={props.maxDays}
                />
            </div>

            {children}
        </div>
    );
}
