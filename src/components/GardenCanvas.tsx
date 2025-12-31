'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import maplibregl, { Map as MaplibreMap, Marker } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Coordinates, PlacedPlant, GardenFeature } from '@/types/garden';

interface GardenCanvasProps {
    center: Coordinates;
    zoom?: number;
    plants: PlacedPlant[];
    features: GardenFeature[];
    onPlantMove?: (plantId: string, coordinates: Coordinates) => void;
    onPlantSelect?: (plantId: string) => void;
    onMapClick?: (coordinates: Coordinates) => void;
    lotBoundary?: GeoJSON.Polygon;
    buildingFootprint?: GeoJSON.Polygon;
}

// Plant emoji icons by category (will be replaced with SVGs later)
const PLANT_ICONS: Record<string, string> = {
    tree: '🌳',
    shrub: '🌿',
    flower: '🌸',
    vegetable: '🥬',
    herb: '🌱',
    grass: '🌾',
    vine: '🍇',
    groundcover: '☘️',
    default: '🌱',
};

export default function GardenCanvas({
    center,
    zoom = 19,
    plants,
    features,
    onPlantMove,
    onPlantSelect,
    onMapClick,
    lotBoundary,
    buildingFootprint,
}: GardenCanvasProps) {
    const mapContainer = useRef<HTMLDivElement>(null);
    const map = useRef<MaplibreMap | null>(null);
    const markersRef = useRef<globalThis.Map<string, Marker>>(new globalThis.Map());
    const [mapLoaded, setMapLoaded] = useState(false);

    const maptilerKey = process.env.NEXT_PUBLIC_MAPTILER_API_KEY;

    // Initialize map
    useEffect(() => {
        if (!mapContainer.current || map.current) return;

        if (!maptilerKey) {
            console.error('MapTiler API key is not configured');
            return;
        }

        map.current = new maplibregl.Map({
            container: mapContainer.current,
            style: `https://api.maptiler.com/maps/hybrid/style.json?key=${maptilerKey}`,
            center: [center.lng, center.lat],
            zoom: zoom,
            pitch: 0,
            bearing: 0,
        });

        map.current.addControl(new maplibregl.NavigationControl(), 'top-right');
        map.current.addControl(new maplibregl.ScaleControl(), 'bottom-left');

        map.current.on('load', () => {
            setMapLoaded(true);
        });

        map.current.on('click', (e) => {
            if (onMapClick) {
                onMapClick({
                    lat: e.lngLat.lat,
                    lng: e.lngLat.lng,
                });
            }
        });

        return () => {
            map.current?.remove();
            map.current = null;
        };
    }, [maptilerKey]);

    // Update center when it changes
    useEffect(() => {
        if (map.current && center.lat !== 0 && center.lng !== 0) {
            map.current.flyTo({
                center: [center.lng, center.lat],
                zoom: zoom,
                duration: 1500,
            });
        }
    }, [center.lat, center.lng, zoom]);

    // Add lot boundary layer
    useEffect(() => {
        if (!map.current || !mapLoaded || !lotBoundary) return;

        const sourceId = 'lot-boundary';
        const layerId = 'lot-boundary-fill';
        const outlineLayerId = 'lot-boundary-outline';

        // Remove existing layers if any
        if (map.current.getLayer(outlineLayerId)) {
            map.current.removeLayer(outlineLayerId);
        }
        if (map.current.getLayer(layerId)) {
            map.current.removeLayer(layerId);
        }
        if (map.current.getSource(sourceId)) {
            map.current.removeSource(sourceId);
        }

        // Add source and layers
        map.current.addSource(sourceId, {
            type: 'geojson',
            data: {
                type: 'Feature',
                geometry: lotBoundary,
                properties: {},
            },
        });

        map.current.addLayer({
            id: layerId,
            type: 'fill',
            source: sourceId,
            paint: {
                'fill-color': '#22c55e',
                'fill-opacity': 0.1,
            },
        });

        map.current.addLayer({
            id: outlineLayerId,
            type: 'line',
            source: sourceId,
            paint: {
                'line-color': '#22c55e',
                'line-width': 3,
                'line-dasharray': [2, 1],
            },
        });
    }, [lotBoundary, mapLoaded]);

    // Add building footprint layer
    useEffect(() => {
        if (!map.current || !mapLoaded || !buildingFootprint) return;

        const sourceId = 'building-footprint';
        const layerId = 'building-footprint-fill';

        // Remove existing if any
        if (map.current.getLayer(layerId)) {
            map.current.removeLayer(layerId);
        }
        if (map.current.getSource(sourceId)) {
            map.current.removeSource(sourceId);
        }

        map.current.addSource(sourceId, {
            type: 'geojson',
            data: {
                type: 'Feature',
                geometry: buildingFootprint,
                properties: {},
            },
        });

        map.current.addLayer({
            id: layerId,
            type: 'fill',
            source: sourceId,
            paint: {
                'fill-color': '#78716c',
                'fill-opacity': 0.7,
            },
        });
    }, [buildingFootprint, mapLoaded]);

    // Manage plant markers
    useEffect(() => {
        if (!map.current || !mapLoaded) return;

        // Remove markers that no longer exist
        markersRef.current.forEach((marker, id) => {
            if (!plants.find(p => p.id === id)) {
                marker.remove();
                markersRef.current.delete(id);
            }
        });

        // Add or update markers
        plants.forEach((plant) => {
            let marker = markersRef.current.get(plant.id);

            if (!marker) {
                // Create new marker element
                const el = document.createElement('div');
                el.className = 'plant-marker-element';
                el.style.cssText = `
          width: 40px;
          height: 40px;
          background: white;
          border: 2px solid #22c55e;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
          cursor: grab;
          box-shadow: 0 2px 8px rgba(0,0,0,0.2);
          transition: transform 0.2s, box-shadow 0.2s;
        `;
                el.textContent = PLANT_ICONS[plant.plantId] || PLANT_ICONS.default;

                // Hover effect
                el.addEventListener('mouseenter', () => {
                    el.style.transform = 'scale(1.1)';
                    el.style.boxShadow = '0 4px 12px rgba(0,0,0,0.3)';
                });
                el.addEventListener('mouseleave', () => {
                    el.style.transform = 'scale(1)';
                    el.style.boxShadow = '0 2px 8px rgba(0,0,0,0.2)';
                });

                // Click handler
                el.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (onPlantSelect) {
                        onPlantSelect(plant.id);
                    }
                });

                marker = new maplibregl.Marker({
                    element: el,
                    draggable: true,
                })
                    .setLngLat([plant.coordinates.lng, plant.coordinates.lat])
                    .addTo(map.current!);

                // Drag end handler
                marker.on('dragend', () => {
                    const lngLat = marker!.getLngLat();
                    if (onPlantMove) {
                        onPlantMove(plant.id, {
                            lat: lngLat.lat,
                            lng: lngLat.lng,
                        });
                    }
                });

                markersRef.current.set(plant.id, marker);
            } else {
                // Update existing marker position
                marker.setLngLat([plant.coordinates.lng, plant.coordinates.lat]);
            }
        });
    }, [plants, mapLoaded, onPlantMove, onPlantSelect]);

    return (
        <div className="relative w-full h-full">
            <div ref={mapContainer} className="w-full h-full" />

            {!maptilerKey && (
                <div className="absolute inset-0 flex items-center justify-center bg-[var(--background)] bg-opacity-90">
                    <div className="card text-center max-w-md">
                        <h3 className="text-lg font-semibold text-[var(--foreground)] mb-2">
                            Map Configuration Required
                        </h3>
                        <p className="text-[var(--foreground-muted)]">
                            Please set your <code className="bg-[var(--color-neutral-100)] dark:bg-[var(--color-neutral-800)] px-1 rounded">NEXT_PUBLIC_MAPTILER_API_KEY</code> in your environment variables.
                        </p>
                    </div>
                </div>
            )}

            {!mapLoaded && maptilerKey && (
                <div className="absolute inset-0 flex items-center justify-center bg-[var(--background)] bg-opacity-75">
                    <div className="flex items-center gap-3 text-[var(--foreground)]">
                        <div className="w-6 h-6 border-2 border-[var(--color-primary-500)] border-t-transparent rounded-full animate-spin" />
                        Loading map...
                    </div>
                </div>
            )}
        </div>
    );
}
