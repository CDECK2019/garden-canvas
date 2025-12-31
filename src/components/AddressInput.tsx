'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import type { PropertyData, Coordinates } from '@/types/garden';

interface AddressInputProps {
    onAddressSelect: (property: PropertyData) => void;
    initialValue?: string;
}

// Simple geocoding using Nominatim (OpenStreetMap) - free, no API key required
async function geocodeWithNominatim(address: string): Promise<{
    lat: number;
    lng: number;
    displayName: string;
} | null> {
    try {
        const response = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1&addressdetails=1`,
            {
                headers: {
                    'User-Agent': 'GardenCanvas/1.0',
                },
            }
        );

        if (!response.ok) return null;

        const results = await response.json();
        if (results.length === 0) return null;

        const result = results[0];
        return {
            lat: parseFloat(result.lat),
            lng: parseFloat(result.lon),
            displayName: result.display_name,
        };
    } catch (error) {
        console.error('Geocoding error:', error);
        return null;
    }
}

export default function AddressInput({ onAddressSelect, initialValue = '' }: AddressInputProps) {
    const [value, setValue] = useState(initialValue);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const inputRef = useRef<HTMLInputElement>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!value.trim()) return;

        setIsLoading(true);
        setError(null);

        try {
            const geocodeResult = await geocodeWithNominatim(value);

            if (!geocodeResult) {
                setError('Could not find that location. Please try a different address or city name.');
                setIsLoading(false);
                return;
            }

            const property: PropertyData = {
                address: value,
                formattedAddress: geocodeResult.displayName,
                coordinates: {
                    lat: geocodeResult.lat,
                    lng: geocodeResult.lng,
                },
            };

            onAddressSelect(property);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to geocode address');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="w-full max-w-2xl relative">
            <form onSubmit={handleSubmit}>
                <div className="relative">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--foreground-muted)]">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                            <circle cx="12" cy="10" r="3" />
                        </svg>
                    </div>

                    <input
                        ref={inputRef}
                        type="text"
                        value={value}
                        onChange={(e) => {
                            setValue(e.target.value);
                            setError(null);
                        }}
                        placeholder="Enter your city, state or address..."
                        className="input !pl-16 pr-28 text-lg h-14"
                        aria-label="Location"
                    />

                    {isLoading ? (
                        <div className="absolute right-4 top-1/2 -translate-y-1/2">
                            <div className="w-5 h-5 border-2 border-[var(--color-primary-500)] border-t-transparent rounded-full animate-spin" />
                        </div>
                    ) : (
                        <button
                            type="submit"
                            disabled={!value.trim()}
                            className="absolute right-2 top-1/2 -translate-y-1/2 btn btn-primary py-2 px-4 disabled:opacity-50"
                        >
                            Find Zone
                        </button>
                    )}
                </div>
            </form>

            {error && (
                <div className="mt-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-300 text-sm">
                    {error}
                </div>
            )}

            <p className="mt-2 text-sm text-[var(--foreground-muted)] text-center">
                Enter your location to auto-detect hardiness zone and climate data
            </p>
        </div>
    );
}
