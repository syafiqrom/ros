import { Head } from '@inertiajs/react';
import type { LatLngExpression } from 'leaflet';
import {
    Map,
    MapTileLayer,
    MapZoomControl,
    MapSearchControl,
    MapMarkerClusterGroup,
    MapMarker,
} from '@/components/ui/map';

OrdersMap.layout = {
    breadcrumbs: [{ title: 'Map (TODO)' }],
};

export default function OrdersMap() {
    const KARA_DELIVERY_COORDINATES = [
        3.0406093, 101.2999615,
    ] satisfies LatLngExpression;
    const CLUSTER_POINTS = [
        { position: [3.20325, 101.63809] },
        { position: [3.427945, 101.55825] },
        { position: [3.0966381, 101.3914884] },
        { position: [3.0249624, 101.47964] },
        { position: [3.0650191, 101.479614] },
        { position: [3.024084, 101.611197] },
        { position: [2.9856603, 101.5470875] },
        { position: [3.0512123, 101.6205254] },
        { position: [2.9374998, 101.8216629] },
        { position: [3.0110989, 101.742335] },
        { position: [3.1500313, 101.4750852] },
        { position: [3.007377, 101.6157257] },
        { position: [3.072392, 101.410973] },
    ] satisfies { position: LatLngExpression }[];

    return (
        <>
            <Head title="Map" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <Map
                    center={KARA_DELIVERY_COORDINATES}
                    zoom={12}
                    className="h-full w-full"
                >
                    <MapTileLayer />
                    <MapMarkerClusterGroup>
                        {CLUSTER_POINTS.map((point, i) => (
                            <MapMarker key={i} position={point.position} />
                        ))}
                    </MapMarkerClusterGroup>
                    <MapSearchControl position="top-1 left-1 " />
                    <MapZoomControl position="bottom-1 right-1" />
                </Map>
            </div>
        </>
    );
}
