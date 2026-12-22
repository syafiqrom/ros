import { Link } from '@inertiajs/react';
import { cn } from '@/lib/utils';
import { MapPin } from 'lucide-react';
import { FitBounds, MapResizer } from '@/components/map-helpers';
import {
    Map,
    MapMarker,
    MapMarkerClusterGroup,
    MapPopup,
    MapTileLayer,
} from '@/components/ui/map';
import { edit as editLocation } from '@/routes/locations';
import { getPinStatus, pinStatusBadge, type Location } from './columns';

const WAREHOUSE = { lat: 3.2251872, lng: 101.5190631 };

export function LocationsMap({
    locations,
    importId,
    showEditLink = true,
    className,
}: {
    locations: Location[];
    importId: string | null;
    showEditLink?: boolean;
    className?: string;
}) {
    const pins = locations.flatMap((location) => {
        const lat = Number(location.latitude);
        const lng = Number(location.longitude);
        if (location.latitude == null || location.longitude == null) return [];
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return [];
        return [{ location, lat, lng }];
    });
    const withoutPin = locations.length - pins.length;

    const peninsula = pins.filter((p) => p.lng < 106);
    const fitPins = peninsula.length > 0 ? peninsula : pins;

    return (
        <div
            className={cn(
                'relative min-h-100 overflow-hidden rounded-md border',
                className,
            )}
        >
            <Map
                center={[WAREHOUSE.lat, WAREHOUSE.lng]}
                zoom={20}
                className="absolute inset-0 size-full"
            >
                <MapResizer />
                <FitBounds
                    points={fitPins.map(({ lat, lng }) => ({ lat, lng }))}
                />
                <MapTileLayer />
                <MapMarkerClusterGroup>
                    {pins.map(({ location, lat, lng }) => {
                        const status = getPinStatus(location);
                        const address = [
                            location.addr1,
                            location.addr2,
                            location.city,
                        ]
                            .filter(Boolean)
                            .join(', ');

                        return (
                            <MapMarker
                                key={location.id}
                                position={{ lat, lng }}
                                icon={
                                    <MapPin
                                        className={
                                            status === 'verified'
                                                ? 'size-8 fill-success stroke-background'
                                                : 'size-8 fill-warning stroke-background'
                                        }
                                    />
                                }
                            >
                                <MapPopup className="w-56">
                                    <div className="space-y-1">
                                        <div className="font-semibold">
                                            {location.name}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                            {address}
                                        </div>
                                        <div className="text-xs">
                                            {pinStatusBadge[status].label}
                                        </div>
                                        {showEditLink && (
                                            <Link
                                                href={editLocation(
                                                    location.id,
                                                    {
                                                        query: importId
                                                            ? {
                                                                  import: importId,
                                                              }
                                                            : {},
                                                    },
                                                )}
                                                className="text-xs font-medium underline"
                                            >
                                                {status === 'verified'
                                                    ? 'Edit pin'
                                                    : 'Check pin'}
                                            </Link>
                                        )}
                                    </div>
                                </MapPopup>
                            </MapMarker>
                        );
                    })}
                </MapMarkerClusterGroup>
            </Map>
            <a
                href="https://www.geoapify.com/"
                target="_blank"
                rel="noreferrer"
                className="absolute bottom-2 left-2 z-[1000] rounded bg-background/90 px-1.5 py-0.5 text-[10px]"
            >
                Powered by Geoapify
            </a>

            <div className="absolute top-2 left-2 z-[1000] rounded-md border bg-background/90 px-2 py-1 text-xs shadow-sm">
                {pins.length} on map
                {withoutPin > 0 && ` · ${withoutPin} without a pin`}
            </div>
        </div>
    );
}
