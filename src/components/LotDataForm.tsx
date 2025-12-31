'use client';

import { useState } from 'react';
import type { PropertyData } from '@/types/garden';

interface LotDataFormProps {
    property: PropertyData;
    onUpdate: (updates: Partial<PropertyData>) => void;
}

const SOIL_TYPES = [
    { value: 'loamy', label: 'Loamy (balanced, ideal for most plants)' },
    { value: 'sandy', label: 'Sandy (drains quickly, low nutrients)' },
    { value: 'clay', label: 'Clay (holds water, heavy)' },
    { value: 'silty', label: 'Silty (smooth, retains moisture)' },
    { value: 'peaty', label: 'Peaty (acidic, high organic matter)' },
    { value: 'chalky', label: 'Chalky (alkaline, stony)' },
    { value: 'unknown', label: "I don't know" },
];

const SUN_EXPOSURE = [
    { value: 'full-sun', label: 'Full Sun (6+ hours direct sunlight)' },
    { value: 'partial-sun', label: 'Partial Sun (4-6 hours)' },
    { value: 'partial-shade', label: 'Partial Shade (2-4 hours)' },
    { value: 'full-shade', label: 'Full Shade (less than 2 hours)' },
    { value: 'mixed', label: 'Mixed (varies across the lot)' },
];

export default function LotDataForm({ property, onUpdate }: LotDataFormProps) {
    const [lotWidth, setLotWidth] = useState<string>(property.lotAreaSqFt ? Math.sqrt(property.lotAreaSqFt).toFixed(0) : '');
    const [lotDepth, setLotDepth] = useState<string>(property.lotAreaSqFt ? Math.sqrt(property.lotAreaSqFt).toFixed(0) : '');
    const [soilType, setSoilType] = useState<string>(property.soilType || 'unknown');
    const [sunExposure, setSunExposure] = useState<string>('mixed');
    const [hasLargeTrees, setHasLargeTrees] = useState<boolean>(false);
    const [hasFence, setHasFence] = useState<boolean>(false);

    const handleSave = () => {
        const width = parseFloat(lotWidth) || 0;
        const depth = parseFloat(lotDepth) || 0;
        const areaSqFt = width * depth;

        onUpdate({
            lotAreaSqFt: areaSqFt > 0 ? areaSqFt : undefined,
            lotAreaAcres: areaSqFt > 0 ? areaSqFt / 43560 : undefined,
            soilType: soilType !== 'unknown' ? soilType : undefined,
        });
    };

    return (
        <div className="space-y-4">
            <h3 className="font-semibold text-[var(--foreground)]">
                Property Details
            </h3>
            <p className="text-sm text-[var(--foreground-muted)]">
                Enter your lot details for better plant recommendations
            </p>

            {/* Lot Dimensions */}
            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="block text-xs text-[var(--foreground-muted)] mb-1">
                        Lot Width (ft)
                    </label>
                    <input
                        type="number"
                        value={lotWidth}
                        onChange={(e) => setLotWidth(e.target.value)}
                        placeholder="e.g. 60"
                        className="input text-sm py-2"
                    />
                </div>
                <div>
                    <label className="block text-xs text-[var(--foreground-muted)] mb-1">
                        Lot Depth (ft)
                    </label>
                    <input
                        type="number"
                        value={lotDepth}
                        onChange={(e) => setLotDepth(e.target.value)}
                        placeholder="e.g. 120"
                        className="input text-sm py-2"
                    />
                </div>
            </div>

            {lotWidth && lotDepth && (
                <div className="text-sm text-[var(--foreground-muted)]">
                    Estimated area: {(parseFloat(lotWidth) * parseFloat(lotDepth)).toLocaleString()} sq ft
                </div>
            )}

            {/* Soil Type */}
            <div>
                <label className="block text-xs text-[var(--foreground-muted)] mb-1">
                    Soil Type
                </label>
                <select
                    value={soilType}
                    onChange={(e) => setSoilType(e.target.value)}
                    className="input text-sm py-2"
                >
                    {SOIL_TYPES.map(type => (
                        <option key={type.value} value={type.value}>
                            {type.label}
                        </option>
                    ))}
                </select>
            </div>

            {/* Sun Exposure */}
            <div>
                <label className="block text-xs text-[var(--foreground-muted)] mb-1">
                    Primary Sun Exposure
                </label>
                <select
                    value={sunExposure}
                    onChange={(e) => setSunExposure(e.target.value)}
                    className="input text-sm py-2"
                >
                    {SUN_EXPOSURE.map(exp => (
                        <option key={exp.value} value={exp.value}>
                            {exp.label}
                        </option>
                    ))}
                </select>
            </div>

            {/* Property Features */}
            <div className="space-y-2">
                <label className="block text-xs text-[var(--foreground-muted)]">
                    Property Features
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                        type="checkbox"
                        checked={hasLargeTrees}
                        onChange={(e) => setHasLargeTrees(e.target.checked)}
                        className="w-4 h-4 rounded border-[var(--border)] accent-[var(--color-primary-500)]"
                    />
                    Has large existing trees
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                        type="checkbox"
                        checked={hasFence}
                        onChange={(e) => setHasFence(e.target.checked)}
                        className="w-4 h-4 rounded border-[var(--border)] accent-[var(--color-primary-500)]"
                    />
                    Has fence or boundary
                </label>
            </div>

            {/* Save Button */}
            <button
                onClick={handleSave}
                className="btn btn-primary w-full"
            >
                Save Property Details
            </button>
        </div>
    );
}
