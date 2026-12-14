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
