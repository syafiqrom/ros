import { router, usePage } from '@inertiajs/react';
import { Download, Printer } from 'lucide-react';
import type { PropsWithChildren } from 'react';
import {
    filterQuery,
    formatRange,
    ReportFilters,
} from '@/components/report-filters';
import { Button, buttonVariants } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCurrentUrl } from '@/hooks/use-current-url';
import {
    deliveryPerformance,
    deliveryPerformanceExport,
    failedDeliveries,
    failedDeliveriesExport,
    truckUtilisation,
    truckUtilisationExport,
    logsheetHistory,
} from '@/routes/reports';
import type { ReportFilterOptions } from '@/types';
const reportTabs: {
    value: string;
    label: string;
    url: string | null;
    usesFilters: boolean;
    exportRoute:
        | typeof deliveryPerformanceExport
        | typeof failedDeliveriesExport
        | typeof truckUtilisationExport
        | null;
}[] = [
    {
        value: 'delivery-performance',
        label: 'Delivery performance',
        url: deliveryPerformance().url,
        usesFilters: true,
        exportRoute: deliveryPerformanceExport,
    },
    {
        value: 'failed-deliveries',
        label: 'Failed deliveries',
        url: failedDeliveries().url,
        usesFilters: true,
        exportRoute: failedDeliveriesExport,
    },
    {
        value: 'truck-utilisation',
        label: 'Truck utilisation',
        url: truckUtilisation().url,
        usesFilters: true,
        exportRoute: truckUtilisationExport,
    },
    {
        value: 'logsheet-history',
        label: 'Logsheet history',
        url: logsheetHistory().url,
        usesFilters: true,
        exportRoute: null,
    },
];

export default function ReportsLayout({ children }: PropsWithChildren) {
    // Partial: some report pages (e.g. logsheet history) don't send the shared filter props.
    const { props } = usePage<Partial<ReportFilterOptions>>();
    const { filters, vehicles, zones, maxDays } = props;
    const { currentUrl } = useCurrentUrl();

    const activeTab =
        reportTabs.find((tab) => tab.url === currentUrl)?.value ?? null;

    // One-line summary of the filters, shown only on paper
    const printSummary = filters
        ? [
              reportTabs.find((t) => t.value === activeTab)?.label,
              formatRange(filters),
              vehicles?.find((v) => String(v.id) === String(filters.vehicle))
                  ?.plate_number ?? 'All trucks',
              filters.zone ?? 'All zones',
          ].join(' · ')
        : null;

    // Same filters as the page, so the file matches what's on screen
    const exportRoute = reportTabs.find(
        (t) => t.value === activeTab,
    )?.exportRoute;
    const exportUrl =
        exportRoute && filters
            ? exportRoute({ query: filterQuery(filters) }).url
            : null;

    function openTab(value: string) {
        const tab = reportTabs.find((t) => t.value === value);

        if (!tab?.url) {
            return;
        }

        // Only carry the date/truck/zone filters to tabs that use them.
        const query = tab.usesFilters && filters ? filterQuery(filters) : {};

        router.get(tab.url, query);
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
                    {printSummary && (
                        <p className="hidden text-sm font-medium print:block">
                            {printSummary}
                        </p>
                    )}
                </div>
                <div className="flex gap-2 print:hidden">
                    {exportUrl && (
                        <a
                            href={exportUrl}
                            className={buttonVariants({ variant: 'outline' })}
                        >
                            <Download />
                            Export
                        </a>
                    )}
                    <Button variant="outline" onClick={() => window.print()}>
                        <Printer />
                        Print
                    </Button>
                </div>
            </div>

            {/* Tabs + filters */}
            <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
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

                {/* Only shown on pages that send the shared filter props */}
                {filters && vehicles && zones && maxDays !== undefined && (
                    <ReportFilters
                        url={currentUrl}
                        filters={filters}
                        vehicles={vehicles}
                        zones={zones}
                        maxDays={maxDays}
                    />
                )}
            </div>

            {children}
        </div>
    );
}
