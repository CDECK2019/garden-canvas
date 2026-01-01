'use client';

import { useState } from 'react';

interface Structure {
    type: 'house' | 'shed' | 'greenhouse' | 'garage' | 'deck' | 'patio' | 'pool' | 'fence';
    label: string;
    icon: string;
    defaultWidth: number;
    defaultHeight: number;
}

const STRUCTURES: Structure[] = [
    { type: 'house', label: 'House', icon: '🏠', defaultWidth: 40, defaultHeight: 30 },
    { type: 'garage', label: 'Garage', icon: '🚗', defaultWidth: 20, defaultHeight: 20 },
    { type: 'shed', label: 'Shed', icon: '🏚️', defaultWidth: 10, defaultHeight: 8 },
    { type: 'greenhouse', label: 'Greenhouse', icon: '🌿', defaultWidth: 12, defaultHeight: 16 },
    { type: 'deck', label: 'Deck', icon: '🪵', defaultWidth: 16, defaultHeight: 12 },
    { type: 'patio', label: 'Patio', icon: '⬜', defaultWidth: 14, defaultHeight: 14 },
    { type: 'pool', label: 'Pool', icon: '🏊', defaultWidth: 15, defaultHeight: 30 },
    { type: 'fence', label: 'Fence', icon: '🧱', defaultWidth: 30, defaultHeight: 1 },
];

interface StructurePaletteProps {
    onStructureAdd: (structure: {
        type: string;
        width: number;
        height: number;
        label: string;
    }) => void;
}

export default function StructurePalette({ onStructureAdd }: StructurePaletteProps) {
    const [selectedType, setSelectedType] = useState<Structure | null>(null);
    const [width, setWidth] = useState(40);
    const [height, setHeight] = useState(30);
    const [label, setLabel] = useState('');

    const handleStructureSelect = (structure: Structure) => {
        setSelectedType(structure);
        setWidth(structure.defaultWidth);
        setHeight(structure.defaultHeight);
        setLabel(structure.label);
    };

    const handleAdd = () => {
        if (!selectedType) return;
        onStructureAdd({
            type: selectedType.type,
            width,
            height,
            label: label || selectedType.label,
        });
        setSelectedType(null);
    };

    return (
        <div className="h-full flex flex-col">
            <div className="p-3 border-b border-[var(--border)]">
                <h3 className="font-semibold text-sm">Add Structures</h3>
                <p className="text-xs text-[var(--foreground-muted)] mt-1">
                    Add buildings and features to your lot
                </p>
            </div>

            {/* Structure grid */}
            <div className="flex-1 overflow-y-auto p-3">
                <div className="grid grid-cols-2 gap-2">
                    {STRUCTURES.map((struct) => (
                        <button
                            key={struct.type}
                            onClick={() => handleStructureSelect(struct)}
                            className={`p-3 rounded-lg border-2 text-center transition-all hover:scale-105
                ${selectedType?.type === struct.type
                                    ? 'border-blue-500 bg-[var(--color-accent-100)] dark:bg-[var(--color-accent-900)]'
                                    : 'border-[var(--border)] hover:border-[var(--color-primary-300)]'}`}
                        >
                            <div className="text-2xl mb-1">{struct.icon}</div>
                            <div className="text-xs font-medium">{struct.label}</div>
                        </button>
                    ))}
                </div>

                {/* Dimension editor */}
                {selectedType && (
                    <div className="mt-4 p-3 bg-[var(--color-neutral-50)] dark:bg-[var(--color-neutral-800)] rounded-lg">
                        <h4 className="font-medium text-sm mb-3 flex items-center gap-2">
                            <span className="text-xl">{selectedType.icon}</span>
                            {selectedType.label} Dimensions
                        </h4>

                        <div className="space-y-3">
                            <div>
                                <label className="block text-xs text-[var(--foreground-muted)] mb-1">
                                    Label
                                </label>
                                <input
                                    type="text"
                                    value={label}
                                    onChange={(e) => setLabel(e.target.value)}
                                    placeholder={selectedType.label}
                                    className="input text-sm py-1.5"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="block text-xs text-[var(--foreground-muted)] mb-1">
                                        Width (ft)
                                    </label>
                                    <input
                                        type="number"
                                        value={width}
                                        onChange={(e) => setWidth(Number(e.target.value) || 10)}
                                        min="4"
                                        max="200"
                                        className="input text-sm py-1.5"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs text-[var(--foreground-muted)] mb-1">
                                        Height (ft)
                                    </label>
                                    <input
                                        type="number"
                                        value={height}
                                        onChange={(e) => setHeight(Number(e.target.value) || 10)}
                                        min="4"
                                        max="200"
                                        className="input text-sm py-1.5"
                                    />
                                </div>
                            </div>

                            <div className="text-xs text-center text-[var(--foreground-muted)]">
                                Area: {(width * height).toLocaleString()} sq ft
                            </div>

                            <button
                                onClick={handleAdd}
                                className="btn btn-primary w-full text-sm"
                            >
                                Add to Canvas
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export { STRUCTURES };
