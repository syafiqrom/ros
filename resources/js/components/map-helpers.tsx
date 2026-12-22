import { useEffect } from 'react';
import { useMap } from 'react-leaflet';

export function MapResizer() {
    const map = useMap();

    useEffect(() => {
        let timer: ReturnType<typeof setTimeout>;
        const observer = new ResizeObserver(() => {
            clearTimeout(timer);
            timer = setTimeout(() => map.invalidateSize(), 100);
        });
        observer.observe(map.getContainer());
        return () => {
            clearTimeout(timer);
            observer.disconnect();
        };
    }, [map]);

    return null;
}

export function FitBounds({
    points,
}: {
    points: { lat: number; lng: number }[];
}) {
    const map = useMap();
    const key = points.map((p) => `${p.lat},${p.lng}`).join('|');

    useEffect(() => {
        if (points.length === 0) return;
        map.fitBounds(
            points.map((p) => [p.lat, p.lng] as [number, number]),
            { padding: [30, 30], maxZoom: 15 },
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [map, key]);

    return null;
}
