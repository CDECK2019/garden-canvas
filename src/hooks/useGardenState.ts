'use client';

import { useState, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import type {
    Garden,
    PropertyData,
    PlacedPlant,
    GardenFeature,
    Coordinates
} from '@/types/garden';

const STORAGE_KEY = 'gardencanvas_garden';

function createEmptyGarden(): Garden {
    return {
        id: uuidv4(),
        name: 'My Garden',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        property: {
            address: '',
            formattedAddress: '',
            coordinates: { lat: 0, lng: 0 },
        },
        plants: [],
        features: [],
        version: 1,
    };
}

function loadGardenFromStorage(): Garden | null {
    if (typeof window === 'undefined') return null;

    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
            return JSON.parse(stored) as Garden;
        }
    } catch (error) {
        console.error('Failed to load garden from storage:', error);
    }
    return null;
}

function saveGardenToStorage(garden: Garden): void {
    if (typeof window === 'undefined') return;

    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(garden));
    } catch (error) {
        console.error('Failed to save garden to storage:', error);
    }
}

export function useGardenState() {
    const [garden, setGarden] = useState<Garden>(() => {
        return loadGardenFromStorage() || createEmptyGarden();
    });

    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Update garden and persist
    const updateGarden = useCallback((updates: Partial<Garden>) => {
        setGarden(prev => {
            const updated = {
                ...prev,
                ...updates,
                updatedAt: new Date().toISOString(),
                version: prev.version + 1,
            };
            saveGardenToStorage(updated);
            return updated;
        });
    }, []);

    // Set property data
    const setProperty = useCallback((property: PropertyData) => {
        updateGarden({ property });
    }, [updateGarden]);

    // Add a plant
    const addPlant = useCallback((plant: PlacedPlant) => {
        setGarden(prev => {
            const updated = {
                ...prev,
                plants: [...prev.plants, plant],
                updatedAt: new Date().toISOString(),
                version: prev.version + 1,
            };
            saveGardenToStorage(updated);
            return updated;
        });
    }, []);

    // Remove a plant
    const removePlant = useCallback((plantId: string) => {
        setGarden(prev => {
            const updated = {
                ...prev,
                plants: prev.plants.filter(p => p.id !== plantId),
                updatedAt: new Date().toISOString(),
                version: prev.version + 1,
            };
            saveGardenToStorage(updated);
            return updated;
        });
    }, []);

    // Update a plant (position, annotations, etc.)
    const updatePlant = useCallback((plantId: string, updates: Partial<PlacedPlant>) => {
        setGarden(prev => {
            const updated = {
                ...prev,
                plants: prev.plants.map(p =>
                    p.id === plantId ? { ...p, ...updates } : p
                ),
                updatedAt: new Date().toISOString(),
                version: prev.version + 1,
            };
            saveGardenToStorage(updated);
            return updated;
        });
    }, []);

    // Move a plant to new coordinates
    const movePlant = useCallback((plantId: string, coordinates: Coordinates) => {
        updatePlant(plantId, { coordinates });
    }, [updatePlant]);

    // Add a garden feature
    const addFeature = useCallback((feature: GardenFeature) => {
        setGarden(prev => {
            const updated = {
                ...prev,
                features: [...prev.features, feature],
                updatedAt: new Date().toISOString(),
                version: prev.version + 1,
            };
            saveGardenToStorage(updated);
            return updated;
        });
    }, []);

    // Remove a feature
    const removeFeature = useCallback((featureId: string) => {
        setGarden(prev => {
            const updated = {
                ...prev,
                features: prev.features.filter(f => f.id !== featureId),
                updatedAt: new Date().toISOString(),
                version: prev.version + 1,
            };
            saveGardenToStorage(updated);
            return updated;
        });
    }, []);

    // Update a feature
    const updateFeature = useCallback((featureId: string, updates: Partial<GardenFeature>) => {
        setGarden(prev => {
            const updated = {
                ...prev,
                features: prev.features.map(f =>
                    f.id === featureId ? { ...f, ...updates } : f
                ),
                updatedAt: new Date().toISOString(),
                version: prev.version + 1,
            };
            saveGardenToStorage(updated);
            return updated;
        });
    }, []);

    // Reset garden
    const resetGarden = useCallback(() => {
        const newGarden = createEmptyGarden();
        saveGardenToStorage(newGarden);
        setGarden(newGarden);
    }, []);

    // Rename garden
    const renameGarden = useCallback((name: string) => {
        updateGarden({ name });
    }, [updateGarden]);

    return {
        garden,
        isLoading,
        error,
        setError,
        setIsLoading,
        // Property
        setProperty,
        // Plants
        addPlant,
        removePlant,
        updatePlant,
        movePlant,
        // Features
        addFeature,
        removeFeature,
        updateFeature,
        // Garden management
        renameGarden,
        resetGarden,
    };
}
