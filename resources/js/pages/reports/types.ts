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

export type RepeatCustomerRow = {
    customer: string;
    failed_dos: number;
    last_failed: string;
};

export type FailedDeliveriesProps = ReportFilterOptions & {
    totals: { failed: number; completed: number };
    byReason: ReasonRow[];
    repeatCustomers: RepeatCustomerRow[];
    failedJobs: FailedJobRow[];
};

export type UtilisationRow = {
    id: number;
    plate_number: string;
    logsheets: number;
    morning: number;
    afternoon: number;
    avg_volume: number;
    peak: number;
    peak_date: string | null;
    peak_batch: string | null;
    capacity: number;
    load: number | null;
    drops: number;
    over_capacity: number;
};

export type TruckUtilisationProps = ReportFilterOptions & {
    totals: {
        logsheets: number;
        morning: number;
        afternoon: number;
        trucksUsed: number;
        trucksTotal: number;
        load: number | null;
        drops: number;
        overCapacity: number;
    };
    perTruck: UtilisationRow[];
};
