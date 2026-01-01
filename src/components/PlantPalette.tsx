'use client';

import { useState, useMemo } from 'react';
import type { Plant, PlantCategory } from '@/types/garden';

interface PlantPaletteProps {
    onPlantSelect: (plant: Plant) => void;
    selectedPlantId?: string;
}

// Initial plant database - will be expanded
const PLANTS: Plant[] = [
    // Trees - Generic first, then specific varieties
    { id: 'generic-tree', commonName: 'Tree (Other)', latinName: 'Arbor', category: 'tree', iconUrl: '🌳', hardinessZones: ['3a', '3b', '4a', '4b', '5a', '5b', '6a', '6b', '7a', '7b', '8a', '8b', '9a'], sunRequirement: 'full-sun', waterNeeds: 'medium', soilPreference: ['loamy'], matureHeightFt: 30, matureWidthFt: 20 },
    { id: 'oak', commonName: 'Oak Tree', latinName: 'Quercus', category: 'tree', iconUrl: '🌳', hardinessZones: ['4a', '4b', '5a', '5b', '6a', '6b', '7a', '7b', '8a', '8b'], sunRequirement: 'full-sun', waterNeeds: 'medium', soilPreference: ['loamy', 'clay'], matureHeightFt: 60, matureWidthFt: 40 },
    { id: 'maple', commonName: 'Maple Tree', latinName: 'Acer', category: 'tree', iconUrl: '🍁', hardinessZones: ['3a', '3b', '4a', '4b', '5a', '5b', '6a', '6b', '7a', '7b', '8a', '8b'], sunRequirement: 'full-sun', waterNeeds: 'medium', soilPreference: ['loamy', 'sandy'], matureHeightFt: 50, matureWidthFt: 35 },
    { id: 'pine', commonName: 'Pine Tree', latinName: 'Pinus', category: 'tree', iconUrl: '🌲', hardinessZones: ['2a', '2b', '3a', '3b', '4a', '4b', '5a', '5b', '6a', '6b', '7a', '7b'], sunRequirement: 'full-sun', waterNeeds: 'low', soilPreference: ['sandy', 'loamy'], matureHeightFt: 60, matureWidthFt: 25 },
    { id: 'cherry', commonName: 'Cherry Tree', latinName: 'Prunus', category: 'tree', iconUrl: '🌸', hardinessZones: ['5a', '5b', '6a', '6b', '7a', '7b', '8a', '8b'], sunRequirement: 'full-sun', waterNeeds: 'medium', soilPreference: ['loamy'], matureHeightFt: 25, matureWidthFt: 25 },
    { id: 'apple', commonName: 'Apple Tree', latinName: 'Malus domestica', category: 'tree', iconUrl: '🍎', hardinessZones: ['4a', '4b', '5a', '5b', '6a', '6b', '7a', '7b', '8a'], sunRequirement: 'full-sun', waterNeeds: 'medium', soilPreference: ['loamy'], matureHeightFt: 20, matureWidthFt: 20 },

    // Shrubs - Generic first
    { id: 'generic-shrub', commonName: 'Shrub (Other)', latinName: 'Frutex', category: 'shrub', iconUrl: '🌿', hardinessZones: ['4a', '4b', '5a', '5b', '6a', '6b', '7a', '7b', '8a', '8b', '9a'], sunRequirement: 'partial-sun', waterNeeds: 'medium', soilPreference: ['loamy'], matureHeightFt: 4, matureWidthFt: 4 },
    { id: 'hydrangea', commonName: 'Hydrangea', latinName: 'Hydrangea macrophylla', category: 'shrub', iconUrl: '💠', hardinessZones: ['5a', '5b', '6a', '6b', '7a', '7b', '8a', '8b', '9a'], sunRequirement: 'partial-sun', waterNeeds: 'high', soilPreference: ['loamy'], matureHeightFt: 6, matureWidthFt: 6 },
    { id: 'boxwood', commonName: 'Boxwood', latinName: 'Buxus', category: 'shrub', iconUrl: '🌿', hardinessZones: ['5a', '5b', '6a', '6b', '7a', '7b', '8a', '8b'], sunRequirement: 'partial-sun', waterNeeds: 'medium', soilPreference: ['loamy', 'sandy'], matureHeightFt: 8, matureWidthFt: 8 },
    { id: 'azalea', commonName: 'Azalea', latinName: 'Rhododendron', category: 'shrub', iconUrl: '🌺', hardinessZones: ['5a', '5b', '6a', '6b', '7a', '7b', '8a', '8b', '9a'], sunRequirement: 'partial-shade', waterNeeds: 'medium', soilPreference: ['loamy', 'sandy'], matureHeightFt: 6, matureWidthFt: 6 },
    { id: 'lavender', commonName: 'Lavender', latinName: 'Lavandula', category: 'shrub', iconUrl: '🪻', hardinessZones: ['5a', '5b', '6a', '6b', '7a', '7b', '8a', '8b', '9a'], sunRequirement: 'full-sun', waterNeeds: 'low', soilPreference: ['sandy', 'loamy'], matureHeightFt: 3, matureWidthFt: 3 },
    { id: 'rose', commonName: 'Rose Bush', latinName: 'Rosa', category: 'shrub', iconUrl: '🌹', hardinessZones: ['4a', '4b', '5a', '5b', '6a', '6b', '7a', '7b', '8a', '8b', '9a'], sunRequirement: 'full-sun', waterNeeds: 'medium', soilPreference: ['loamy'], matureHeightFt: 5, matureWidthFt: 4 },

    // Flowers - Generic first
    { id: 'generic-flower', commonName: 'Flower (Other)', latinName: 'Flos', category: 'flower', iconUrl: '🌸', hardinessZones: ['4a', '4b', '5a', '5b', '6a', '6b', '7a', '7b', '8a', '8b'], sunRequirement: 'full-sun', waterNeeds: 'medium', soilPreference: ['loamy'], matureHeightFt: 2, matureWidthFt: 1 },
    { id: 'tulip', commonName: 'Tulip', latinName: 'Tulipa', category: 'flower', iconUrl: '🌷', hardinessZones: ['3a', '3b', '4a', '4b', '5a', '5b', '6a', '6b', '7a', '7b'], sunRequirement: 'full-sun', waterNeeds: 'medium', soilPreference: ['loamy', 'sandy'], matureHeightFt: 1.5, matureWidthFt: 0.5 },
    { id: 'sunflower', commonName: 'Sunflower', latinName: 'Helianthus', category: 'flower', iconUrl: '🌻', hardinessZones: ['4a', '4b', '5a', '5b', '6a', '6b', '7a', '7b', '8a', '8b', '9a'], sunRequirement: 'full-sun', waterNeeds: 'medium', soilPreference: ['loamy'], matureHeightFt: 8, matureWidthFt: 2 },
    { id: 'daisy', commonName: 'Daisy', latinName: 'Bellis perennis', category: 'flower', iconUrl: '🌼', hardinessZones: ['4a', '4b', '5a', '5b', '6a', '6b', '7a', '7b', '8a'], sunRequirement: 'full-sun', waterNeeds: 'medium', soilPreference: ['loamy'], matureHeightFt: 1, matureWidthFt: 1 },
    { id: 'petunia', commonName: 'Petunia', latinName: 'Petunia', category: 'flower', iconUrl: '🪻', hardinessZones: ['9a', '9b', '10a', '10b', '11a'], sunRequirement: 'full-sun', waterNeeds: 'medium', soilPreference: ['loamy', 'sandy'], matureHeightFt: 1, matureWidthFt: 2 },
    { id: 'hibiscus', commonName: 'Hibiscus', latinName: 'Hibiscus', category: 'flower', iconUrl: '🌺', hardinessZones: ['9a', '9b', '10a', '10b', '11a'], sunRequirement: 'full-sun', waterNeeds: 'high', soilPreference: ['loamy'], matureHeightFt: 8, matureWidthFt: 6 },

    // Vegetables - Generic first
    { id: 'generic-vegetable', commonName: 'Vegetable (Other)', latinName: 'Olus', category: 'vegetable', iconUrl: '🥬', hardinessZones: ['4a', '4b', '5a', '5b', '6a', '6b', '7a', '7b', '8a', '8b', '9a'], sunRequirement: 'full-sun', waterNeeds: 'medium', soilPreference: ['loamy'], matureHeightFt: 2, matureWidthFt: 2 },
    { id: 'tomato', commonName: 'Tomato', latinName: 'Solanum lycopersicum', category: 'vegetable', iconUrl: '🍅', hardinessZones: ['4a', '4b', '5a', '5b', '6a', '6b', '7a', '7b', '8a', '8b', '9a', '9b'], sunRequirement: 'full-sun', waterNeeds: 'high', soilPreference: ['loamy'], matureHeightFt: 6, matureWidthFt: 3 },
    { id: 'pepper', commonName: 'Bell Pepper', latinName: 'Capsicum annuum', category: 'vegetable', iconUrl: '🫑', hardinessZones: ['4a', '4b', '5a', '5b', '6a', '6b', '7a', '7b', '8a', '8b', '9a'], sunRequirement: 'full-sun', waterNeeds: 'medium', soilPreference: ['loamy'], matureHeightFt: 3, matureWidthFt: 2 },
    { id: 'carrot', commonName: 'Carrot', latinName: 'Daucus carota', category: 'vegetable', iconUrl: '🥕', hardinessZones: ['3a', '3b', '4a', '4b', '5a', '5b', '6a', '6b', '7a', '7b', '8a', '8b', '9a'], sunRequirement: 'full-sun', waterNeeds: 'medium', soilPreference: ['sandy', 'loamy'], matureHeightFt: 1, matureWidthFt: 0.5 },
    { id: 'lettuce', commonName: 'Lettuce', latinName: 'Lactuca sativa', category: 'vegetable', iconUrl: '🥬', hardinessZones: ['4a', '4b', '5a', '5b', '6a', '6b', '7a', '7b', '8a', '8b', '9a'], sunRequirement: 'partial-sun', waterNeeds: 'high', soilPreference: ['loamy'], matureHeightFt: 1, matureWidthFt: 1 },
    { id: 'cucumber', commonName: 'Cucumber', latinName: 'Cucumis sativus', category: 'vegetable', iconUrl: '🥒', hardinessZones: ['4a', '4b', '5a', '5b', '6a', '6b', '7a', '7b', '8a', '8b', '9a', '9b'], sunRequirement: 'full-sun', waterNeeds: 'high', soilPreference: ['loamy'], matureHeightFt: 1, matureWidthFt: 6 },

    // Herbs - Generic first
    { id: 'generic-herb', commonName: 'Herb (Other)', latinName: 'Herba', category: 'herb', iconUrl: '🌿', hardinessZones: ['4a', '4b', '5a', '5b', '6a', '6b', '7a', '7b', '8a', '8b', '9a'], sunRequirement: 'full-sun', waterNeeds: 'medium', soilPreference: ['loamy'], matureHeightFt: 1, matureWidthFt: 1 },
    { id: 'basil', commonName: 'Basil', latinName: 'Ocimum basilicum', category: 'herb', iconUrl: '🌱', hardinessZones: ['10a', '10b', '11a'], sunRequirement: 'full-sun', waterNeeds: 'medium', soilPreference: ['loamy'], matureHeightFt: 2, matureWidthFt: 1 },
    { id: 'mint', commonName: 'Mint', latinName: 'Mentha', category: 'herb', iconUrl: '🍃', hardinessZones: ['3a', '3b', '4a', '4b', '5a', '5b', '6a', '6b', '7a', '7b', '8a', '8b'], sunRequirement: 'partial-sun', waterNeeds: 'high', soilPreference: ['loamy'], matureHeightFt: 2, matureWidthFt: 2 },
    { id: 'rosemary', commonName: 'Rosemary', latinName: 'Salvia rosmarinus', category: 'herb', iconUrl: '🌿', hardinessZones: ['7a', '7b', '8a', '8b', '9a', '9b', '10a', '10b'], sunRequirement: 'full-sun', waterNeeds: 'low', soilPreference: ['sandy', 'loamy'], matureHeightFt: 4, matureWidthFt: 3 },
    { id: 'thyme', commonName: 'Thyme', latinName: 'Thymus vulgaris', category: 'herb', iconUrl: '🌿', hardinessZones: ['5a', '5b', '6a', '6b', '7a', '7b', '8a', '8b', '9a'], sunRequirement: 'full-sun', waterNeeds: 'low', soilPreference: ['sandy', 'loamy'], matureHeightFt: 1, matureWidthFt: 1 },
];

const CATEGORIES: { id: PlantCategory | 'all'; label: string; icon: string }[] = [
    { id: 'all', label: 'All Plants', icon: '🌱' },
    { id: 'tree', label: 'Trees', icon: '🌳' },
    { id: 'shrub', label: 'Shrubs', icon: '🌿' },
    { id: 'flower', label: 'Flowers', icon: '🌸' },
    { id: 'vegetable', label: 'Vegetables', icon: '🥬' },
    { id: 'herb', label: 'Herbs', icon: '🌱' },
];

export default function PlantPalette({ onPlantSelect, selectedPlantId }: PlantPaletteProps) {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<PlantCategory | 'all'>('all');

    const filteredPlants = useMemo(() => {
        return PLANTS.filter(plant => {
            // Category filter
            if (selectedCategory !== 'all' && plant.category !== selectedCategory) {
                return false;
            }

            // Search filter
            if (searchQuery) {
                const query = searchQuery.toLowerCase();
                return (
                    plant.commonName.toLowerCase().includes(query) ||
                    plant.latinName.toLowerCase().includes(query)
                );
            }

            return true;
        });
    }, [searchQuery, selectedCategory]);

    return (
        <div className="flex flex-col h-full">
            {/* Header */}
            <div className="p-4 border-b border-[var(--border)]">
                <h2 className="text-lg font-semibold text-[var(--foreground)] mb-3">Plants</h2>

                {/* Search */}
                <div className="relative mb-3">
                    <svg
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--foreground-muted)]"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                    >
                        <circle cx="11" cy="11" r="8" />
                        <path d="m21 21-4.3-4.3" />
                    </svg>
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search plants..."
                        className="input py-2 text-sm"
                        style={{ paddingLeft: '2.5rem' }}
                    />
                </div>

                {/* Category tabs */}
                <div className="flex flex-wrap gap-1">
                    {CATEGORIES.map(cat => (
                        <button
                            key={cat.id}
                            onClick={() => setSelectedCategory(cat.id)}
                            className={`
                px-2 py-1 text-xs rounded-full transition-colors
                ${selectedCategory === cat.id
                                    ? 'bg-[var(--color-primary-600)] text-white'
                                    : 'bg-[var(--color-neutral-100)] dark:bg-[var(--color-neutral-800)] text-[var(--foreground-muted)] hover:bg-[var(--color-primary-100)] dark:hover:bg-[var(--color-primary-900)]'
                                }
              `}
                        >
                            {cat.icon} {cat.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Plant grid */}
            <div className="flex-1 overflow-y-auto p-4">
                {filteredPlants.length === 0 ? (
                    <div className="text-center text-[var(--foreground-muted)] py-8">
                        No plants found
                    </div>
                ) : (
                    <div className="plant-grid">
                        {filteredPlants.map(plant => (
                            <button
                                key={plant.id}
                                onClick={() => onPlantSelect(plant)}
                                className={`
                  plant-item
                  ${selectedPlantId === plant.id ? 'ring-2 ring-[var(--color-primary-500)]' : ''}
                `}
                                title={`${plant.commonName} (${plant.latinName})`}
                            >
                                <span className="plant-icon">{plant.iconUrl}</span>
                                <span className="plant-name">{plant.commonName}</span>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Info footer */}
            <div className="p-3 border-t border-[var(--border)] text-xs text-[var(--foreground-muted)]">
                {filteredPlants.length} plants • Click to place on map
            </div>
        </div>
    );
}

// Export plants for use elsewhere
export { PLANTS };
