'use client';

import { useState, useCallback, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import AddressInput from '@/components/AddressInput';
import PlantPalette, { PLANTS } from '@/components/PlantPalette';
import StructurePalette from '@/components/StructurePalette';
import AIChat from '@/components/AIChat';
import GridCanvas, { type CanvasPlant, type CanvasStructure } from '@/components/GridCanvas';
import ThemeToggle from '@/components/ThemeToggle';
import { useGardenState } from '@/hooks/useGardenState';
import type { PropertyData, Plant } from '@/types/garden';

type AppMode = 'location' | 'lot-setup' | 'design';
type RightTab = 'details' | 'ai';
type LeftTab = 'plants' | 'structures';

export default function Home() {
  const { garden, setProperty } = useGardenState();

  // Start with 'location' always to avoid hydration mismatch, then update on client
  const [mode, setMode] = useState<AppMode>('location');
  const [isHydrated, setIsHydrated] = useState(false);

  // Fix hydration: calculate correct mode only on client after mount
  useEffect(() => {
    setIsHydrated(true);
    if (garden.property.lotAreaSqFt && garden.property.address) {
      setMode('design');
    } else if (garden.property.address) {
      setMode('lot-setup');
    }
  }, [garden.property.lotAreaSqFt, garden.property.address]);

  const [selectedPlant, setSelectedPlant] = useState<Plant | null>(null);
  const [leftTab, setLeftTab] = useState<LeftTab>('plants');
  const [rightTab, setRightTab] = useState<RightTab>('details');

  // Canvas items (local state for now)
  const [canvasPlants, setCanvasPlants] = useState<CanvasPlant[]>([]);
  const [canvasStructures, setCanvasStructures] = useState<CanvasStructure[]>([]);
  const [selectedPlantId, setSelectedPlantId] = useState<string | null>(null);
  const [selectedStructureId, setSelectedStructureId] = useState<string | null>(null);

  // Lot dimensions
  const [lotWidth, setLotWidth] = useState<number>(garden.property.lotWidthFt || 60);
  const [lotDepth, setLotDepth] = useState<number>(garden.property.lotDepthFt || 100);

  // Compass direction (0 = N at top, 90 = E at top, etc.)
  const [compassDirection, setCompassDirection] = useState<number>(0);

  // Fetch environment data
  const fetchEnvironmentData = useCallback(async (coords: { lat: number; lng: number }) => {
    try {
      const response = await fetch(`/api/environment?lat=${coords.lat}&lng=${coords.lng}`);
      if (response.ok) return await response.json();
    } catch (error) {
      console.error('Failed to fetch environment data:', error);
    }
    return null;
  }, []);

  // Handle location selection
  const handleAddressSelect = useCallback(async (property: PropertyData) => {
    const envData = await fetchEnvironmentData(property.coordinates);
    setProperty({
      ...property,
      hardinessZone: envData?.hardinessZone,
      soilType: envData?.estimatedSoilType,
      annualRainfallInches: envData?.avgAnnualRainfallInches,
    });
    setMode('lot-setup');
  }, [setProperty, fetchEnvironmentData]);

  // Handle lot setup completion
  const handleLotSetupComplete = useCallback(() => {
    setProperty({
      ...garden.property,
      lotWidthFt: lotWidth,
      lotDepthFt: lotDepth,
      lotAreaSqFt: lotWidth * lotDepth,
    });
    setMode('design');
  }, [garden.property, setProperty, lotWidth, lotDepth]);

  // Handle plant placement on canvas
  const handlePlantPlace = useCallback((position: { x: number; y: number }) => {
    if (!selectedPlant) return;
    const newPlant: CanvasPlant = {
      id: uuidv4(),
      plantId: selectedPlant.id,
      x: position.x,
      y: position.y,
    };
    setCanvasPlants(prev => [...prev, newPlant]);
  }, [selectedPlant]);

  // Handle plant move (drag-and-drop)
  const handlePlantMove = useCallback((plantId: string, position: { x: number; y: number }) => {
    setCanvasPlants(prev => prev.map(p =>
      p.id === plantId ? { ...p, x: position.x, y: position.y } : p
    ));
  }, []);

  // Handle structure move (drag-and-drop)
  const handleStructureMove = useCallback((structureId: string, position: { x: number; y: number }) => {
    setCanvasStructures(prev => prev.map(s =>
      s.id === structureId ? { ...s, x: position.x, y: position.y } : s
    ));
  }, []);

  // Handle structure resize/update
  const handleStructureUpdate = useCallback((structureId: string, updates: { x: number; y: number; width: number; height: number }) => {
    setCanvasStructures(prev => prev.map(s =>
      s.id === structureId ? { ...s, ...updates } : s
    ));
  }, []);

  // Handle structure add
  const handleStructureAdd = useCallback((structure: { type: string; width: number; height: number; label: string }) => {
    const newStructure: CanvasStructure = {
      id: uuidv4(),
      type: structure.type as CanvasStructure['type'],
      x: 5, // Default position
      y: 5,
      width: structure.width,
      height: structure.height,
      label: structure.label,
    };
    setCanvasStructures(prev => [...prev, newStructure]);
  }, []);

  // Get selected items
  const selectedCanvasPlant = selectedPlantId ? canvasPlants.find(p => p.id === selectedPlantId) : null;
  const selectedPlantDetails = selectedCanvasPlant ? PLANTS.find(p => p.id === selectedCanvasPlant.plantId) : null;
  const selectedStructure = selectedStructureId ? canvasStructures.find(s => s.id === selectedStructureId) : null;

  // Show loading state during hydration to prevent mismatch
  if (!isHydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-green-50 to-white dark:from-neutral-950 dark:to-neutral-900">
        <div className="text-center">
          <div className="text-6xl mb-4 animate-pulse">🌱</div>
          <p className="text-neutral-500">Loading GardenCanvas...</p>
        </div>
      </div>
    );
  }

  // Location input mode
  if (mode === 'location') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-8 bg-gradient-to-b from-green-50 to-white dark:from-neutral-950 dark:to-neutral-900 relative">
        <div className="absolute top-4 right-4">
          <ThemeToggle />
        </div>
        <div className="mb-8 text-center animate-fade-in">
          <div className="text-6xl mb-4">🌱</div>
          <h1 className="text-4xl font-bold text-green-800 dark:text-green-400 mb-2">GardenCanvas</h1>
          <p className="text-lg text-neutral-600 dark:text-neutral-400 max-w-md">
            Design your garden with location-aware plant recommendations
          </p>
        </div>
        <div className="w-full max-w-2xl">
          <AddressInput onAddressSelect={handleAddressSelect} />
        </div>
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl">
          {[
            { icon: '📍', title: 'Auto Zone Detection', desc: 'Hardiness zone & climate data' },
            { icon: '📐', title: 'Custom Lot Layout', desc: 'Design to scale' },
            { icon: '🤖', title: 'AI Advisor', desc: 'Personalized tips' },
          ].map(f => (
            <div key={f.title} className="bg-[var(--background-secondary)] p-6 rounded-xl shadow-sm border border-[var(--border)] text-center">
              <div className="text-3xl mb-2">{f.icon}</div>
              <h3 className="font-semibold mb-1">{f.title}</h3>
              <p className="text-sm text-[var(--foreground-muted)]">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Lot setup mode
  if (mode === 'lot-setup') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-8 bg-gradient-to-b from-green-50 to-white dark:from-neutral-950 dark:to-neutral-900 relative">
        <div className="absolute top-4 right-4">
          <ThemeToggle />
        </div>
        <div className="mb-6 text-center">
          <h2 className="text-2xl font-bold text-neutral-800 dark:text-neutral-200">Set Up Your Lot</h2>
          <p className="text-neutral-500 mt-1">{garden.property.formattedAddress || garden.property.address}</p>
          <div className="flex justify-center gap-2 mt-3">
            {garden.property.hardinessZone && (
              <span className="px-3 py-1 bg-[var(--color-primary-100)] dark:bg-[var(--color-primary-900)] text-[var(--color-primary-700)] dark:text-[var(--color-primary-300)] rounded-full text-sm font-medium">
                Zone {garden.property.hardinessZone}
              </span>
            )}
            {garden.property.annualRainfallInches && (
              <span className="px-3 py-1 bg-[var(--color-accent-100)] dark:bg-[var(--color-accent-900)] text-[var(--color-accent-700)] dark:text-[var(--color-accent-300)] rounded-full text-sm font-medium">
                ~{garden.property.annualRainfallInches}" rain/yr
              </span>
            )}
          </div>
        </div>

        <div className="bg-[var(--background-secondary)] p-6 rounded-xl shadow-lg w-full max-w-md border border-[var(--border)]">
          <h3 className="font-semibold text-lg mb-4">Lot Dimensions</h3>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm text-[var(--foreground-muted)] mb-1">Width (feet)</label>
              <input type="number" value={lotWidth} onChange={(e) => setLotWidth(Number(e.target.value) || 60)}
                className="input text-lg" min="10" max="500" />
            </div>
            <div>
              <label className="block text-sm text-[var(--foreground-muted)] mb-1">Depth (feet)</label>
              <input type="number" value={lotDepth} onChange={(e) => setLotDepth(Number(e.target.value) || 100)}
                className="input text-lg" min="10" max="500" />
            </div>
          </div>
          <p className="text-center text-[var(--foreground-muted)] mb-4">
            Total: <strong>{(lotWidth * lotDepth).toLocaleString()}</strong> sq ft
          </p>
          <div className="flex gap-3">
            <button onClick={() => setMode('location')} className="btn btn-secondary flex-1">← Back</button>
            <button onClick={handleLotSetupComplete} className="btn btn-primary flex-1">Start Designing →</button>
          </div>
        </div>
      </div>
    );
  }

  // Design mode
  return (
    <div className="h-screen flex flex-col bg-neutral-50 dark:bg-neutral-900">
      {/* Header */}
      <header className="h-14 px-4 flex items-center justify-between bg-white dark:bg-neutral-800 border-b border-neutral-200 dark:border-neutral-700 shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={() => setMode('location')} className="text-2xl hover:scale-110 transition">🌱</button>
          <div>
            <h1 className="font-semibold text-neutral-800 dark:text-neutral-200">{garden.name}</h1>
            <p className="text-xs text-neutral-500">{garden.property.formattedAddress || garden.property.address}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {garden.property.hardinessZone && (
            <span className="px-2 py-1 bg-[var(--color-primary-100)] dark:bg-[var(--color-primary-900)] text-[var(--color-primary-700)] dark:text-[var(--color-primary-300)] rounded text-xs font-medium">Zone {garden.property.hardinessZone}</span>
          )}
          <span className="text-sm text-[var(--foreground-muted)]">{canvasPlants.length} plants · {canvasStructures.length} structures</span>
          <button onClick={() => setMode('lot-setup')} className="text-sm text-[var(--foreground-muted)] hover:text-[var(--foreground)]">Edit Lot</button>
          <div className="ml-2 pl-2 border-l border-neutral-200 dark:border-neutral-700">
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        {/* Left sidebar with tabs */}
        <aside className="w-64 bg-white dark:bg-neutral-800 border-r border-neutral-200 dark:border-neutral-700 flex flex-col shrink-0">
          {/* Tabs */}
          <div className="flex border-b border-neutral-200 dark:border-neutral-700">
            <button
              onClick={() => setLeftTab('plants')}
              className={`flex-1 py-2 text-sm font-medium transition ${leftTab === 'plants' ? 'text-green-600 border-b-2 border-green-600' : 'text-neutral-500 hover:text-neutral-700'}`}
            >🌱 Plants</button>
            <button
              onClick={() => setLeftTab('structures')}
              className={`flex-1 py-2 text-sm font-medium transition ${leftTab === 'structures' ? 'text-green-600 border-b-2 border-green-600' : 'text-neutral-500 hover:text-neutral-700'}`}
            >🏠 Structures</button>
          </div>
          {/* Tab content */}
          <div className="flex-1 overflow-hidden">
            {leftTab === 'plants'
              ? <PlantPalette onPlantSelect={setSelectedPlant} selectedPlantId={selectedPlant?.id} />
              : <StructurePalette onStructureAdd={handleStructureAdd} />}
          </div>
        </aside>

        {/* Main canvas */}
        <main className="flex-1 relative min-w-0">
          <GridCanvas
            lotWidthFt={lotWidth}
            lotDepthFt={lotDepth}
            plants={canvasPlants}
            structures={canvasStructures}
            onPlantPlace={handlePlantPlace}
            onPlantSelect={(id) => { setSelectedPlantId(id); setSelectedStructureId(null); setRightTab('details'); }}
            onStructureSelect={(id) => { setSelectedStructureId(id); setSelectedPlantId(null); setRightTab('details'); }}
            onPlantMove={handlePlantMove}
            onStructureMove={handleStructureMove}
            onStructureUpdate={handleStructureUpdate}
            onLotResize={({ width, depth }) => {
              setLotWidth(width);
              setLotDepth(depth);
            }}
            compassDirection={compassDirection}
            onCompassChange={setCompassDirection}
            selectedPlantType={selectedPlant?.id}
            selectedPlantIcon={selectedPlant?.iconUrl}
            selectedStructureId={selectedStructureId}
            selectedPlantId={selectedPlantId}
          />

          {/* Selected plant indicator */}
          {selectedPlant && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-white/95 dark:bg-neutral-800/95 backdrop-blur px-4 py-2 rounded-lg shadow-lg flex items-center gap-3 border border-green-300">
              <span className="text-2xl">{selectedPlant.iconUrl}</span>
              <span className="font-medium">{selectedPlant.commonName}</span>
              <span className="text-sm text-neutral-500">Click to place</span>
              <button onClick={() => setSelectedPlant(null)} className="ml-2 text-neutral-400 hover:text-neutral-600">✕</button>
            </div>
          )}
        </main>

        {/* Right sidebar with tabs */}
        <aside className="w-72 bg-white dark:bg-neutral-800 border-l border-neutral-200 dark:border-neutral-700 flex flex-col shrink-0">
          {/* Tabs */}
          <div className="flex border-b border-neutral-200 dark:border-neutral-700">
            <button
              onClick={() => setRightTab('details')}
              className={`flex-1 py-2 text-sm font-medium transition ${rightTab === 'details' ? 'text-green-600 border-b-2 border-green-600' : 'text-neutral-500 hover:text-neutral-700'}`}
            >Details</button>
            <button
              onClick={() => setRightTab('ai')}
              className={`flex-1 py-2 text-sm font-medium transition ${rightTab === 'ai' ? 'text-green-600 border-b-2 border-green-600' : 'text-neutral-500 hover:text-neutral-700'}`}
            >🤖 AI Advisor</button>
          </div>

          {/* Tab content */}
          <div className="flex-1 overflow-y-auto">
            {rightTab === 'ai' ? (
              <AIChat garden={garden} />
            ) : (
              <div className="p-4">
                {selectedCanvasPlant && selectedPlantDetails ? (
                  <div>
                    <h3 className="font-semibold mb-3">Plant Details</h3>
                    <div className="text-center mb-4">
                      <span className="text-5xl">{selectedPlantDetails.iconUrl}</span>
                      <p className="font-medium mt-2">{selectedPlantDetails.commonName}</p>
                      <p className="text-sm text-neutral-500 italic">{selectedPlantDetails.latinName}</p>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between"><span className="text-neutral-500">Sun</span><span className="capitalize">{selectedPlantDetails.sunRequirement.replace('-', ' ')}</span></div>
                      <div className="flex justify-between"><span className="text-neutral-500">Water</span><span className="capitalize">{selectedPlantDetails.waterNeeds}</span></div>
                      <div className="flex justify-between"><span className="text-neutral-500">Size</span><span>{selectedPlantDetails.matureHeightFt}'H × {selectedPlantDetails.matureWidthFt}'W</span></div>
                    </div>
                    <button onClick={() => {
                      setCanvasPlants(prev => prev.filter(p => p.id !== selectedPlantId));
                      setSelectedPlantId(null);
                    }} className="w-full mt-4 py-2 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/30">Remove</button>
                  </div>
                ) : selectedStructure ? (
                  <div>
                    <h3 className="font-semibold mb-3">Structure Details</h3>
                    <div className="text-center mb-4">
                      <span className="text-5xl">{selectedStructure.type === 'house' ? '🏠' : selectedStructure.type === 'shed' ? '🏚️' : selectedStructure.type === 'greenhouse' ? '🌿' : selectedStructure.type === 'garage' ? '🚗' : selectedStructure.type === 'deck' ? '🪵' : selectedStructure.type === 'pool' ? '🏊' : '🏗️'}</span>
                    </div>

                    <div className="space-y-3">
                      {/* Editable label */}
                      <div>
                        <label className="block text-xs text-neutral-500 mb-1">Label</label>
                        <input
                          type="text"
                          value={selectedStructure.label || ''}
                          onChange={(e) => {
                            setCanvasStructures(prev => prev.map(s =>
                              s.id === selectedStructureId ? { ...s, label: e.target.value } : s
                            ));
                          }}
                          className="input text-sm"
                        />
                      </div>

                      {/* Editable dimensions */}
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-xs text-neutral-500 mb-1">Width (ft)</label>
                          <input
                            type="number"
                            value={selectedStructure.width}
                            onChange={(e) => {
                              const newWidth = Number(e.target.value) || 10;
                              setCanvasStructures(prev => prev.map(s =>
                                s.id === selectedStructureId ? { ...s, width: Math.max(4, Math.min(200, newWidth)) } : s
                              ));
                            }}
                            min="4"
                            max="200"
                            className="input text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-[var(--foreground-muted)] mb-1">Height (ft)</label>
                          <input
                            type="number"
                            value={selectedStructure.height}
                            onChange={(e) => {
                              const newHeight = Number(e.target.value) || 10;
                              setCanvasStructures(prev => prev.map(s =>
                                s.id === selectedStructureId ? { ...s, height: Math.max(4, Math.min(200, newHeight)) } : s
                              ));
                            }}
                            min="4"
                            max="200"
                            className="input text-sm"
                          />
                        </div>
                      </div>

                      {/* Computed area */}
                      <div className="text-center py-2 bg-[var(--color-neutral-100)] dark:bg-[var(--color-neutral-800)] rounded-lg">
                        <span className="text-sm text-[var(--foreground-muted)]">Area: </span>
                        <span className="font-medium">{(selectedStructure.width * selectedStructure.height).toLocaleString()} sq ft</span>
                      </div>

                      {/* Position (editable) */}
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-xs text-[var(--foreground-muted)] mb-1">X Position (ft)</label>
                          <input
                            type="number"
                            value={Math.round(selectedStructure.x)}
                            onChange={(e) => {
                              const newX = Number(e.target.value) || 0;
                              setCanvasStructures(prev => prev.map(s =>
                                s.id === selectedStructureId ? { ...s, x: Math.max(0, newX) } : s
                              ));
                            }}
                            min="0"
                            className="input text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-[var(--foreground-muted)] mb-1">Y Position (ft)</label>
                          <input
                            type="number"
                            value={Math.round(selectedStructure.y)}
                            onChange={(e) => {
                              const newY = Number(e.target.value) || 0;
                              setCanvasStructures(prev => prev.map(s =>
                                s.id === selectedStructureId ? { ...s, y: Math.max(0, newY) } : s
                              ));
                            }}
                            min="0"
                            className="input text-sm"
                          />
                        </div>
                      </div>

                      <div className="text-xs text-[var(--foreground-muted)] text-center">
                        Type: {selectedStructure.type}
                      </div>
                    </div>

                    <button onClick={() => {
                      setCanvasStructures(prev => prev.filter(s => s.id !== selectedStructureId));
                      setSelectedStructureId(null);
                    }} className="w-full mt-4 py-2 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/30">Remove Structure</button>
                  </div>
                ) : (
                  <div className="text-center text-[var(--foreground-muted)] py-8">
                    <p>Select a plant or structure</p>
                    <p className="text-sm mt-1">to view details</p>
                  </div>
                )}

                {/* Property summary */}
                <div className="mt-6 pt-4 border-t border-[var(--border)]">
                  <h4 className="font-semibold text-sm mb-2">Property</h4>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between"><span className="text-[var(--foreground-muted)]">Lot</span><span>{garden.property.lotWidthFt}' × {garden.property.lotDepthFt}'</span></div>
                    <div className="flex justify-between"><span className="text-[var(--foreground-muted)]">Area</span><span>{garden.property.lotAreaSqFt?.toLocaleString()} sq ft</span></div>
                    {garden.property.soilType && (<div className="flex justify-between"><span className="text-[var(--foreground-muted)]">Soil</span><span className="capitalize">{garden.property.soilType}</span></div>)}
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
