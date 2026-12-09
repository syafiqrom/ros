export type Facility = {
    id: number;
    name: string;
    type: string;
    address: string;
    city: string;
    postcode: string | null;
    state: string | null;
    latitude: number;
    longitude: number;
    radius_m: number;
    is_default: boolean;
};

export const FACILITY_TYPE_LABELS: Record<string, string> = {
    warehouse: 'Warehouse',
    distribution_centre: 'Distribution centre',
    port: 'Port',
    hub: 'Hub',
    other: 'Other',
};
