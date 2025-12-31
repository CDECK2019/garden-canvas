// GardenCanvas Type Definitions

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface PropertyData {
  address: string;
  formattedAddress: string;
  coordinates: Coordinates;
  placeId?: string;
  // Lot dimensions (manual entry)
  lotWidthFt?: number;
  lotDepthFt?: number;
  // Parcel data
  lotBoundary?: GeoJSON.Polygon;
  lotAreaSqFt?: number;
  lotAreaAcres?: number;
  // Building data
  buildingFootprint?: GeoJSON.Polygon;
  // Environmental data
  hardinessZone?: string;
  soilType?: string;
  annualRainfallInches?: number;
}

export interface SunExposure {
  zone: 'full-sun' | 'partial-sun' | 'partial-shade' | 'full-shade';
  hoursOfSun: number;
  direction: 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';
}

export interface Plant {
  id: string;
  commonName: string;
  latinName: string;
  category: PlantCategory;
  iconUrl: string;
  // Growing requirements
  hardinessZones: string[];  // e.g., ['5a', '5b', '6a', '6b', '7a']
  sunRequirement: 'full-sun' | 'partial-sun' | 'partial-shade' | 'full-shade';
  waterNeeds: 'low' | 'medium' | 'high';
  soilPreference: string[];
  // Dimensions
  matureHeightFt: number;
  matureWidthFt: number;
  // Metadata
  description?: string;
  plantingTips?: string;
}

export type PlantCategory =
  | 'tree'
  | 'shrub'
  | 'flower'
  | 'vegetable'
  | 'herb'
  | 'grass'
  | 'vine'
  | 'groundcover';

export interface PlacedPlant {
  id: string;
  plantId: string;
  coordinates: Coordinates;
  // User annotations
  customName?: string;
  notes?: string;
  plantedDate?: string;
  // Display
  rotation?: number;
  scale?: number;
}

export interface GardenFeature {
  id: string;
  type: 'fence' | 'path' | 'structure' | 'water-feature' | 'bed' | 'lawn' | 'tree-existing';
  geometry: GeoJSON.Geometry;
  label?: string;
  notes?: string;
  isEditable: boolean;
}

export interface Garden {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  property: PropertyData;
  plants: PlacedPlant[];
  features: GardenFeature[];
  version: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  // Context at time of message
  gardenContext?: {
    zone: string;
    plantCount: number;
    soilType?: string;
  };
}
