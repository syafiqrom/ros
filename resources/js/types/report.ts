export type ReportFilterValues = {
    from: string;
    to: string;
    vehicle: string | number | null;
    zone: string | null;
};

export type ReportFilterOptions = {
    filters: ReportFilterValues;
    vehicles: { id: number; plate_number: string }[];
    zones: string[];
    maxDays: number;
};
