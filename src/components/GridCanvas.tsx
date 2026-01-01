'use client';

import { useRef, useState, useCallback, useEffect } from 'react';
import { useTheme } from './ThemeProvider';

interface CanvasPlant {
    id: string;
    plantId: string;
    x: number; // feet from left
    y: number; // feet from top
    notes?: string;
}

interface CanvasStructure {
    id: string;
    type: 'house' | 'shed' | 'greenhouse' | 'garage' | 'deck' | 'patio' | 'pool' | 'fence';
    x: number;
    y: number;
    width: number;
    height: number;
    label?: string;
}

interface GridCanvasProps {
    lotWidthFt: number;
    lotDepthFt: number;
    plants: CanvasPlant[];
    structures: CanvasStructure[];
    onPlantPlace?: (position: { x: number; y: number }) => void;
    onPlantSelect?: (plantId: string) => void;
    onStructureSelect?: (structureId: string) => void;
    onPlantMove?: (plantId: string, position: { x: number; y: number }) => void;
    onStructureMove?: (structureId: string, position: { x: number; y: number }) => void;
    onStructureUpdate?: (structureId: string, updates: { x: number; y: number; width: number; height: number }) => void;
    onLotResize?: (dimensions: { width: number; depth: number }) => void;
    compassDirection?: number; // Degrees (0 = N at top, 90 = E at top, etc.)
    onCompassChange?: (degrees: number) => void;
    selectedPlantType?: string | null;
    selectedPlantIcon?: string;
    selectedStructureId?: string | null;
    selectedPlantId?: string | null;
}

// Plant icons
const PLANT_ICONS: Record<string, string> = {
    'oak-tree': '🌳', 'maple-tree': '🍁', 'pine-tree': '🌲', 'apple-tree': '🍎',
    'cherry-tree': '🌸', 'hydrangea': '💠', 'boxwood': '🌿', 'azalea': '🌺',
    'rose-bush': '🌹', 'lavender': '💜', 'tulip': '🌷', 'sunflower': '🌻',
    'daisy': '🌼', 'tomato': '🍅', 'pepper': '🫑', 'carrot': '🥕',
    'lettuce': '🥬', 'cucumber': '🥒', 'basil': '🌱', 'mint': '🍃',
    'rosemary': '🌿', 'thyme': '🌿', default: '🌱',
};

// Structure colors and labels
const STRUCTURE_STYLES: Record<string, { fill: string; stroke: string; label: string }> = {
    house: { fill: '#a3a3a3', stroke: '#525252', label: '🏠 House' },
    shed: { fill: '#d4a373', stroke: '#9c6644', label: '🏚️ Shed' },
    greenhouse: { fill: '#86efac', stroke: '#22c55e', label: '🌿 Greenhouse' },
    garage: { fill: '#9ca3af', stroke: '#6b7280', label: '🚗 Garage' },
    deck: { fill: '#fcd34d', stroke: '#f59e0b', label: '🪵 Deck' },
    patio: { fill: '#cbd5e1', stroke: '#94a3b8', label: '⬜ Patio' },
    pool: { fill: '#7dd3fc', stroke: '#0ea5e9', label: '🏊 Pool' },
    fence: { fill: '#8b5a2b', stroke: '#5c3d1e', label: '🧱 Fence' },
};

const GRID_SPACING_FT = 5;

interface DragState {
    type: 'plant' | 'structure';
    id: string;
    startX: number;
    startY: number;
    offsetX: number;
    offsetY: number;
}

type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface ResizeState {
    id: string;
    handle: ResizeHandle;
    startX: number; // Mouse start X (feet)
    startY: number; // Mouse start Y (feet)
    startLeft: number; // Structure start X
    startTop: number; // Structure start Y
    startWidth: number;
    startHeight: number;
}

export default function GridCanvas({
    lotWidthFt,
    lotDepthFt,
    plants,
    structures,
    onPlantPlace,
    onPlantSelect,
    onStructureSelect,
    onPlantMove,
    onStructureMove,
    onStructureUpdate,
    onLotResize,
    compassDirection,
    onCompassChange,
    selectedPlantType,
    selectedPlantIcon,
    selectedStructureId,
    selectedPlantId,
}: GridCanvasProps) {
    const canvasRef = useRef<HTMLDivElement>(null);
    const [canvasSize, setCanvasSize] = useState({ width: 800, height: 600 });
    const [hoveredItem, setHoveredItem] = useState<string | null>(null);
    const [dragState, setDragState] = useState<DragState | null>(null);
    const [dragPosition, setDragPosition] = useState<{ x: number; y: number } | null>(null);
    const [resizeState, setResizeState] = useState<ResizeState | null>(null);
    const [resizePreview, setResizePreview] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
    const { theme } = useTheme();

    // Theme-aware colors for the grass pattern
    const grassColors = theme === 'dark'
        ? { base: '#1a3a1a', accent: '#2d5a2d', stroke: '#4ade80' }
        : { base: '#dcfce7', accent: '#bbf7d0', stroke: '#22c55e' };

    // Calculate scale (pixels per foot)
    const scale = Math.min(
        (canvasSize.width - 80) / lotWidthFt,
        (canvasSize.height - 80) / lotDepthFt
    );

    const canvasWidthPx = lotWidthFt * scale;
    const canvasHeightPx = lotDepthFt * scale;
    const offsetX = (canvasSize.width - canvasWidthPx) / 2;
    const offsetY = (canvasSize.height - canvasHeightPx) / 2;

    // Resize observer
    useEffect(() => {
        if (!canvasRef.current) return;
        const observer = new ResizeObserver((entries) => {
            for (const entry of entries) {
                setCanvasSize({
                    width: entry.contentRect.width,
                    height: entry.contentRect.height,
                });
            }
        });
        observer.observe(canvasRef.current);
        return () => observer.disconnect();
    }, []);

    const pixelsToFeet = useCallback((px: number, py: number) => ({
        x: Math.max(0, Math.min(lotWidthFt, (px - offsetX) / scale)),
        y: Math.max(0, Math.min(lotDepthFt, (py - offsetY) / scale)),
    }), [offsetX, offsetY, scale, lotWidthFt, lotDepthFt]);

    const feetToPixels = useCallback((fx: number, fy: number) => ({
        x: fx * scale + offsetX,
        y: fy * scale + offsetY,
    }), [offsetX, offsetY, scale]);

    // Handle canvas click for plant placement
    const handleCanvasClick = useCallback((e: React.MouseEvent) => {
        if (dragState) return; // Don't place while dragging
        if (!onPlantPlace || !selectedPlantType) return;
        const rect = canvasRef.current?.getBoundingClientRect();
        if (!rect) return;

        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        const pos = pixelsToFeet(px, py);

        if (pos.x >= 0 && pos.x <= lotWidthFt && pos.y >= 0 && pos.y <= lotDepthFt) {
            onPlantPlace(pos);
        }
    }, [onPlantPlace, selectedPlantType, pixelsToFeet, lotWidthFt, lotDepthFt, dragState]);

    // Drag handlers
    const handleDragStart = useCallback((
        e: React.MouseEvent,
        type: 'plant' | 'structure',
        id: string,
        itemX: number,
        itemY: number
    ) => {
        e.preventDefault();
        e.stopPropagation();

        const rect = canvasRef.current?.getBoundingClientRect();
        if (!rect) return;

        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        const itemPos = feetToPixels(itemX, itemY);

        setDragState({
            type,
            id,
            startX: itemX,
            startY: itemY,
            offsetX: px - itemPos.x,
            offsetY: py - itemPos.y,
        });
        setDragPosition({ x: itemX, y: itemY });

        // Select the item being dragged
        if (type === 'plant') {
            onPlantSelect?.(id);
        } else {
            onStructureSelect?.(id);
        }
    }, [feetToPixels, onPlantSelect, onStructureSelect]);

    const handleResizeStart = useCallback((e: React.MouseEvent, id: string, handle: ResizeHandle) => {
        e.preventDefault();
        e.stopPropagation();

        const structure = structures.find(s => s.id === id);
        if (!structure) return;

        const rect = canvasRef.current?.getBoundingClientRect();
        if (!rect) return;

        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        const mousePos = pixelsToFeet(px, py);

        setResizeState({
            id,
            handle,
            startX: mousePos.x,
            startY: mousePos.y,
            startLeft: structure.x,
            startTop: structure.y,
            startWidth: structure.width,
            startHeight: structure.height,
        });
        setResizePreview({
            x: structure.x,
            y: structure.y,
            width: structure.width,
            height: structure.height,
        });
    }, [structures, pixelsToFeet]);

    const handleMouseMove = useCallback((e: React.MouseEvent) => {
        const rect = canvasRef.current?.getBoundingClientRect();
        if (!rect) return;

        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;

        if (resizeState) {
            const mousePos = pixelsToFeet(px, py);
            const dx = mousePos.x - resizeState.startX;
            const dy = mousePos.y - resizeState.startY;

            let newX = resizeState.startLeft;
            let newY = resizeState.startTop;
            let newW = resizeState.startWidth;
            let newH = resizeState.startHeight;

            // Update based on handle
            if (resizeState.handle.includes('e')) newW = Math.max(4, resizeState.startWidth + dx);
            if (resizeState.handle.includes('w')) {
                newW = Math.max(4, resizeState.startWidth - dx);
                newX = resizeState.startLeft + (resizeState.startWidth - newW);
            }
            if (resizeState.handle.includes('s')) newH = Math.max(4, resizeState.startHeight + dy);
            if (resizeState.handle.includes('n')) {
                newH = Math.max(4, resizeState.startHeight - dy);
                newY = resizeState.startTop + (resizeState.startHeight - newH);
            }

            setResizePreview({ x: newX, y: newY, width: newW, height: newH });
            return;
        }

        if (dragState) {
            const offsetPx = px - dragState.offsetX;
            const offsetPy = py - dragState.offsetY;
            const pos = pixelsToFeet(offsetPx, offsetPy);

            // Clamp to lot bounds
            let newX = Math.max(0, Math.min(lotWidthFt, pos.x));
            let newY = Math.max(0, Math.min(lotDepthFt, pos.y));

            // For structures, also account for their size
            if (dragState.type === 'structure') {
                const structure = structures.find(s => s.id === dragState.id);
                if (structure) {
                    newX = Math.max(0, Math.min(lotWidthFt - structure.width, newX));
                    newY = Math.max(0, Math.min(lotDepthFt - structure.height, newY));
                }
            }

            setDragPosition({ x: newX, y: newY });
        }
    }, [dragState, resizeState, pixelsToFeet, lotWidthFt, lotDepthFt, structures]);

    const handleMouseUp = useCallback(() => {
        if (resizeState && resizePreview) {
            onStructureUpdate?.(resizeState.id, resizePreview);
            setResizeState(null);
            setResizePreview(null);
        } else if (dragState && dragPosition) {
            // Notify parent of the move
            if (dragState.type === 'plant') {
                onPlantMove?.(dragState.id, dragPosition);
            } else {
                onStructureMove?.(dragState.id, dragPosition);
            }
            setDragState(null);
            setDragPosition(null);
        }
    }, [dragState, dragPosition, resizeState, resizePreview, onPlantMove, onStructureMove, onStructureUpdate]);

    // Global mouse up listener for completing drags outside the canvas
    useEffect(() => {
        const handleGlobalMouseUp = () => {
            if (resizeState && resizePreview) {
                onStructureUpdate?.(resizeState.id, resizePreview);
                setResizeState(null);
                setResizePreview(null);
            } else if (dragState && dragPosition) {
                if (dragState.type === 'plant') {
                    onPlantMove?.(dragState.id, dragPosition);
                } else {
                    onStructureMove?.(dragState.id, dragPosition);
                }
                setDragState(null);
                setDragPosition(null);
            }
        };

        if (dragState || resizeState) {
            window.addEventListener('mouseup', handleGlobalMouseUp);
            return () => window.removeEventListener('mouseup', handleGlobalMouseUp);
        }
    }, [dragState, dragPosition, resizeState, resizePreview, onPlantMove, onStructureMove, onStructureUpdate]);

    // Get current position for items (use drag position if dragging)
    const getPlantPosition = (plant: CanvasPlant) => {
        if (dragState?.type === 'plant' && dragState.id === plant.id && dragPosition) {
            return dragPosition;
        }
        return { x: plant.x, y: plant.y };
    };

    const getStructurePosition = (structure: CanvasStructure) => {
        if (resizeState?.id === structure.id && resizePreview) {
            return resizePreview;
        }
        if (dragState?.type === 'structure' && dragState.id === structure.id && dragPosition) {
            return { ...structure, ...dragPosition };
        }
        return structure;
    };

    // Grid lines
    const gridLines = [];
    for (let x = 0; x <= lotWidthFt; x += GRID_SPACING_FT) {
        const px = feetToPixels(x, 0);
        gridLines.push(
            <line key={`v-${x}`} x1={px.x} y1={offsetY} x2={px.x} y2={offsetY + canvasHeightPx}
                stroke="rgba(34,197,94,0.2)" strokeWidth={x % 10 === 0 ? 1.5 : 0.5} />
        );
    }
    for (let y = 0; y <= lotDepthFt; y += GRID_SPACING_FT) {
        const py = feetToPixels(0, y);
        gridLines.push(
            <line key={`h-${y}`} x1={offsetX} y1={py.y} x2={offsetX + canvasWidthPx} y2={py.y}
                stroke="rgba(34,197,94,0.2)" strokeWidth={y % 10 === 0 ? 1.5 : 0.5} />
        );
    }

    // Determine cursor
    const getCursor = () => {
        if (dragState) return 'grabbing';
        if (selectedPlantType) return 'crosshair';
        return 'default';
    };

    return (
        <div
            ref={canvasRef}
            className="relative w-full h-full bg-gradient-to-br from-green-50 to-green-100 dark:from-neutral-900 dark:to-neutral-800 overflow-hidden"
            onClick={handleCanvasClick}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            style={{ cursor: getCursor() }}
        >
            <svg width={canvasSize.width} height={canvasSize.height} className="absolute inset-0">
                {/* Lot background - grass texture */}
                <defs>
                    <pattern id="grass" patternUnits="userSpaceOnUse" width="20" height="20">
                        <rect width="20" height="20" fill={grassColors.base} />
                        <circle cx="5" cy="5" r="1" fill={grassColors.accent} />
                        <circle cx="15" cy="15" r="1" fill={grassColors.accent} />
                    </pattern>
                </defs>

                <rect x={offsetX} y={offsetY} width={canvasWidthPx} height={canvasHeightPx}
                    fill="url(#grass)" stroke={grassColors.stroke} strokeWidth="2" rx="4" />

                {/* Grid */}
                {gridLines}

                {/* Structures */}
                {/* Structures */}
                {structures.map((struct) => {
                    const pos = getStructurePosition(struct);
                    const pixelPos = feetToPixels(pos.x, pos.y);
                    const w = pos.width * scale;
                    const h = pos.height * scale;
                    const style = STRUCTURE_STYLES[struct.type] || STRUCTURE_STYLES.house;
                    const isSelected = selectedStructureId === struct.id;
                    const isHovered = hoveredItem === struct.id;
                    const isDragging = dragState?.type === 'structure' && dragState.id === struct.id;

                    return (
                        <g key={struct.id}>
                            <rect
                                x={pixelPos.x}
                                y={pixelPos.y}
                                width={w}
                                height={h}
                                fill={style.fill}
                                stroke={isSelected ? '#3b82f6' : style.stroke}
                                strokeWidth={isSelected ? 3 : 2}
                                strokeDasharray={isDragging ? '5,5' : undefined}
                                rx="2"
                                opacity={isDragging ? 0.7 : isHovered ? 0.9 : 0.8}
                                style={{ cursor: 'grab' }}
                                onMouseDown={(e) => handleDragStart(e, 'structure', struct.id, struct.x, struct.y)}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    if (!dragState) onStructureSelect?.(struct.id);
                                }}
                                onMouseEnter={() => !dragState && setHoveredItem(struct.id)}
                                onMouseLeave={() => setHoveredItem(null)}
                            />
                            <text
                                x={pixelPos.x + w / 2}
                                y={pixelPos.y + h / 2}
                                textAnchor="middle"
                                dominantBaseline="middle"
                                fontSize="12"
                                fill="#374151"
                                style={{ pointerEvents: 'none', userSelect: 'none' }}
                            >
                                {struct.label || struct.type}
                            </text>
                            <text
                                x={pixelPos.x + w / 2}
                                y={pixelPos.y + h / 2 + 14}
                                textAnchor="middle"
                                dominantBaseline="middle"
                                fontSize="10"
                                fill="#6b7280"
                                style={{ pointerEvents: 'none', userSelect: 'none' }}
                            >
                                {Math.round(pos.width)}&apos; × {Math.round(pos.height)}&apos;
                            </text>

                            {/* Resize Handles (only when selected and not dragging) */}
                            {isSelected && !dragState && (
                                <>
                                    {/* Selection border */}
                                    <rect
                                        x={pixelPos.x - 2}
                                        y={pixelPos.y - 2}
                                        width={w + 4}
                                        height={h + 4}
                                        fill="none"
                                        stroke="#3b82f6"
                                        strokeWidth="2"
                                        strokeDasharray="4"
                                        pointerEvents="none"
                                    />
                                    {['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map((handle) => {
                                        const hType = handle as ResizeHandle;
                                        let cx = 0; // relative to rect
                                        let cy = 0;

                                        if (hType.includes('e')) cx = w;
                                        if (hType.includes('w')) cx = 0;
                                        if (!hType.includes('e') && !hType.includes('w')) cx = w / 2;

                                        if (hType.includes('s')) cy = h;
                                        if (hType.includes('n')) cy = 0;
                                        if (!hType.includes('s') && !hType.includes('n')) cy = h / 2;

                                        return (
                                            <rect
                                                key={handle}
                                                x={pixelPos.x + cx - 4}
                                                y={pixelPos.y + cy - 4}
                                                width={8}
                                                height={8}
                                                fill="white"
                                                stroke="#3b82f6"
                                                strokeWidth={1}
                                                style={{ cursor: `${hType}-resize` }}
                                                onMouseDown={(e) => handleResizeStart(e, struct.id, hType)}
                                            />
                                        );
                                    })}
                                </>
                            )}
                        </g>
                    );
                })}

                {/* Lot boundary */}
                <rect x={offsetX} y={offsetY} width={canvasWidthPx} height={canvasHeightPx}
                    fill="none" stroke="#15803d" strokeWidth="3" rx="4" />

                {/* Lot resize handles - only show if onLotResize is provided */}
                {onLotResize && (
                    <>
                        {/* Right edge handle */}
                        <rect
                            x={offsetX + canvasWidthPx - 4}
                            y={offsetY + canvasHeightPx / 2 - 12}
                            width="8"
                            height="24"
                            rx="2"
                            fill="#15803d"
                            className="cursor-ew-resize"
                            style={{ cursor: 'ew-resize' }}
                            onMouseDown={(e) => {
                                e.stopPropagation();
                                const startX = e.clientX;
                                const startWidth = lotWidthFt;

                                const handleMouseMove = (moveE: MouseEvent) => {
                                    const deltaX = moveE.clientX - startX;
                                    const deltaFt = Math.round(deltaX / scale);
                                    const newWidth = Math.max(20, Math.min(500, startWidth + deltaFt));
                                    onLotResize({ width: newWidth, depth: lotDepthFt });
                                };

                                const handleMouseUp = () => {
                                    document.removeEventListener('mousemove', handleMouseMove);
                                    document.removeEventListener('mouseup', handleMouseUp);
                                };

                                document.addEventListener('mousemove', handleMouseMove);
                                document.addEventListener('mouseup', handleMouseUp);
                            }}
                        />
                        {/* Bottom edge handle */}
                        <rect
                            x={offsetX + canvasWidthPx / 2 - 12}
                            y={offsetY + canvasHeightPx - 4}
                            width="24"
                            height="8"
                            rx="2"
                            fill="#15803d"
                            className="cursor-ns-resize"
                            style={{ cursor: 'ns-resize' }}
                            onMouseDown={(e) => {
                                e.stopPropagation();
                                const startY = e.clientY;
                                const startDepth = lotDepthFt;

                                const handleMouseMove = (moveE: MouseEvent) => {
                                    const deltaY = moveE.clientY - startY;
                                    const deltaFt = Math.round(deltaY / scale);
                                    const newDepth = Math.max(20, Math.min(500, startDepth + deltaFt));
                                    onLotResize({ width: lotWidthFt, depth: newDepth });
                                };

                                const handleMouseUp = () => {
                                    document.removeEventListener('mousemove', handleMouseMove);
                                    document.removeEventListener('mouseup', handleMouseUp);
                                };

                                document.addEventListener('mousemove', handleMouseMove);
                                document.addEventListener('mouseup', handleMouseUp);
                            }}
                        />
                        {/* Corner handle (SE) */}
                        <rect
                            x={offsetX + canvasWidthPx - 6}
                            y={offsetY + canvasHeightPx - 6}
                            width="12"
                            height="12"
                            rx="2"
                            fill="#15803d"
                            className="cursor-nwse-resize"
                            style={{ cursor: 'nwse-resize' }}
                            onMouseDown={(e) => {
                                e.stopPropagation();
                                const startX = e.clientX;
                                const startY = e.clientY;
                                const startWidth = lotWidthFt;
                                const startDepth = lotDepthFt;

                                const handleMouseMove = (moveE: MouseEvent) => {
                                    const deltaX = moveE.clientX - startX;
                                    const deltaY = moveE.clientY - startY;
                                    const deltaWidthFt = Math.round(deltaX / scale);
                                    const deltaDepthFt = Math.round(deltaY / scale);
                                    const newWidth = Math.max(20, Math.min(500, startWidth + deltaWidthFt));
                                    const newDepth = Math.max(20, Math.min(500, startDepth + deltaDepthFt));
                                    onLotResize({ width: newWidth, depth: newDepth });
                                };

                                const handleMouseUp = () => {
                                    document.removeEventListener('mousemove', handleMouseMove);
                                    document.removeEventListener('mouseup', handleMouseUp);
                                };

                                document.addEventListener('mousemove', handleMouseMove);
                                document.addEventListener('mouseup', handleMouseUp);
                            }}
                        />
                    </>
                )}
            </svg>

            {/* Plants layer (HTML for better interaction) */}
            {plants.map((plant) => {
                const pos = getPlantPosition(plant);
                const pixelPos = feetToPixels(pos.x, pos.y);
                const icon = PLANT_ICONS[plant.plantId] || PLANT_ICONS.default;
                const isHovered = hoveredItem === plant.id;
                const isSelected = selectedPlantId === plant.id;
                const isDragging = dragState?.type === 'plant' && dragState.id === plant.id;

                return (
                    <div
                        key={plant.id}
                        className={`absolute flex items-center justify-center w-10 h-10 -ml-5 -mt-5
              bg-white dark:bg-neutral-700 border-2 rounded-full shadow-lg
              transition-all duration-75
              ${isDragging ? 'scale-125 shadow-2xl z-20 opacity-80' : 'hover:scale-110'}
              ${isSelected ? 'border-blue-500 ring-2 ring-blue-300 z-10' : isHovered ? 'scale-110 border-blue-400 shadow-xl' : 'border-green-400'}`}
                        style={{
                            left: pixelPos.x,
                            top: pixelPos.y,
                            fontSize: '22px',
                            cursor: isDragging ? 'grabbing' : 'grab',
                        }}
                        onMouseDown={(e) => handleDragStart(e, 'plant', plant.id, plant.x, plant.y)}
                        onClick={(e) => {
                            e.stopPropagation();
                            if (!dragState) onPlantSelect?.(plant.id);
                        }}
                        onMouseEnter={() => !dragState && setHoveredItem(plant.id)}
                        onMouseLeave={() => setHoveredItem(null)}
                    >
                        {icon}
                    </div>
                );
            })}

            {/* Drag position indicator */}
            {dragState && dragPosition && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-black/70 text-white px-3 py-1 rounded-lg text-sm z-30">
                    Position: {Math.round(dragPosition.x)}&apos; × {Math.round(dragPosition.y)}&apos;
                </div>
            )}

            {/* Selected plant indicator */}
            {selectedPlantType && !dragState && (
                <div className="absolute top-4 left-4 bg-white/90 dark:bg-neutral-800/90 backdrop-blur px-4 py-2 rounded-lg shadow-lg flex items-center gap-2 text-sm border border-green-300">
                    <span className="text-2xl">{selectedPlantIcon || '🌱'}</span>
                    <span className="font-medium">Click to place</span>
                </div>
            )}

            {/* Scale indicator */}
            <div className="absolute bottom-4 left-4 bg-white/90 dark:bg-neutral-800/90 backdrop-blur px-3 py-2 rounded-lg shadow text-xs">
                <div className="flex items-center gap-2">
                    <div className="h-1 bg-green-600 rounded" style={{ width: 10 * scale }} />
                    <span className="text-neutral-600 dark:text-neutral-300">10 ft</span>
                </div>
                <div className="mt-1 text-neutral-500">
                    {lotWidthFt}&apos; × {lotDepthFt}&apos; ({(lotWidthFt * lotDepthFt).toLocaleString()} sq ft)
                </div>
            </div>

            {/* Compass - Click to rotate */}
            <div
                className="absolute top-4 right-4 bg-white/90 dark:bg-neutral-800/90 backdrop-blur w-12 h-12 rounded-full shadow flex items-center justify-center cursor-pointer hover:shadow-lg transition-shadow group"
                onClick={() => {
                    const newDirection = ((compassDirection || 0) + 45) % 360;
                    onCompassChange?.(newDirection);
                }}
                title="Click to rotate (or drag to set direction)"
            >
                <div
                    className="flex flex-col items-center justify-center"
                    style={{ transform: `rotate(${compassDirection || 0}deg)` }}
                >
                    <span className="text-[10px] font-bold text-[var(--color-primary-700)] dark:text-[var(--color-primary-400)] -mb-0.5">N</span>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" className="text-[var(--color-primary-600)]">
                        <path d="M12 2 L8 10 L12 8 L16 10 Z" />
                    </svg>
                </div>
                <div className="absolute inset-0 rounded-full border-2 border-transparent group-hover:border-[var(--color-primary-400)] transition-colors" />
            </div>

            {/* Instructions hint */}
            <div className="absolute bottom-4 right-4 bg-white/90 dark:bg-neutral-800/90 backdrop-blur px-3 py-2 rounded-lg shadow text-xs text-[var(--foreground-muted)]">
                <p>🖱️ Drag to move items</p>
                <p>➕ Click to place plants</p>
            </div>
        </div>
    );
}

export type { CanvasPlant, CanvasStructure };
