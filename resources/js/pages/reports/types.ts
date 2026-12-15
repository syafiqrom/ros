import type { ReportFilterOptions } from '@/types';

export type Counts = {
    delivered: number;
    failed: number;
    cancelled: number;
};

export type DayRow = Counts & { date: string };

export type TruckRow = Counts & {
    id: number;
    plate_number: string;
    logsheets: number;
    morning: number;
    afternoon: number;
};

export type DeliveryPerformanceProps = ReportFilterOptions & {
    totals: Counts & { logsheets: number };
    perDay: DayRow[];
    perTruck: TruckRow[];
};

export type ReasonRow = { label: string; count: number };

export type FailedJobRow = {
    id: number;
    vbeln: string;
    customer: string | null;
    date: string;
    reason: string;
    truck: string;
};

export type FailedDeliveriesProps = ReportFilterOptions & {
    totals: { failed: number; completed: number };
    byReason: ReasonRow[];
    repeatCustomers: number;
    failedJobs: FailedJobRow[];
};
