import { NextRequest, NextResponse } from 'next/server';

// Fetch environmental data for a location
// Uses free APIs: phzmapi.org for hardiness zone, Open-Meteo for climate data

interface EnvironmentDataResponse {
    hardinessZone: string;
    avgAnnualRainfallInches?: number;
    avgMinTempF?: number;
    avgMaxTempF?: number;
    estimatedSoilType?: string;
    climateType?: string;
}

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const lat = searchParams.get('lat');
    const lng = searchParams.get('lng');

    if (!lat || !lng) {
        return NextResponse.json(
            { error: 'Missing lat or lng parameters' },
            { status: 400 }
        );
    }

    const latNum = parseFloat(lat);
    const lngNum = parseFloat(lng);

    try {
        // Fetch hardiness zone
        const zone = await fetchHardinessZone(latNum, lngNum);

        // Fetch climate data from Open-Meteo (free, no API key)
        const climate = await fetchClimateData(latNum, lngNum);

        // Estimate soil type based on region (rough approximation)
        const estimatedSoil = estimateSoilType(latNum, lngNum, climate.avgAnnualRainfallInches);

        const response: EnvironmentDataResponse = {
            hardinessZone: zone,
            avgAnnualRainfallInches: climate.avgAnnualRainfallInches,
            avgMinTempF: climate.avgMinTempF,
            avgMaxTempF: climate.avgMaxTempF,
            estimatedSoilType: estimatedSoil,
            climateType: climate.climateType,
        };

        return NextResponse.json(response);
    } catch (error) {
        console.error('Environment data fetch error:', error);

        // Return partial data if some APIs fail
        const fallbackZone = estimateHardinessZone(latNum);
        return NextResponse.json({
            hardinessZone: fallbackZone,
            estimated: true,
        });
    }
}

async function fetchHardinessZone(lat: number, lng: number): Promise<string> {
    try {
        const response = await fetch(
            `https://phzmapi.org/${lng}/${lat}.json`,
            {
                headers: { 'Accept': 'application/json' },
                next: { revalidate: 86400 }
            }
        );

        if (response.ok) {
            const data = await response.json();
            return data.zone;
        }
    } catch (error) {
        console.error('Hardiness zone fetch failed:', error);
    }

    return estimateHardinessZone(lat);
}

async function fetchClimateData(lat: number, lng: number): Promise<{
    avgAnnualRainfallInches: number;
    avgMinTempF: number;
    avgMaxTempF: number;
    climateType: string;
}> {
    try {
        // Open-Meteo climate API (free, no key required)
        const response = await fetch(
            `https://climate-api.open-meteo.com/v1/climate?latitude=${lat}&longitude=${lng}&start_date=2020-01-01&end_date=2023-12-31&models=EC_Earth3P_HR&daily=temperature_2m_min,temperature_2m_max,precipitation_sum`,
            { next: { revalidate: 86400 * 7 } } // Cache for a week
        );

        if (response.ok) {
            const data = await response.json();

            // Calculate averages from daily data
            const temps = data.daily;
            const minTemps: number[] = temps.temperature_2m_min || [];
            const maxTemps: number[] = temps.temperature_2m_max || [];
            const precip: number[] = temps.precipitation_sum || [];

            const avgMin = minTemps.length > 0
                ? (minTemps.reduce((a, b) => a + b, 0) / minTemps.length) * 9 / 5 + 32
                : 32;
            const avgMax = maxTemps.length > 0
                ? (maxTemps.reduce((a, b) => a + b, 0) / maxTemps.length) * 9 / 5 + 32
                : 75;
            const totalPrecipMm = precip.reduce((a, b) => a + b, 0);
            const avgAnnualPrecipInches = (totalPrecipMm / 4) * 0.0394; // Convert mm to inches, divide by years

            return {
                avgAnnualRainfallInches: Math.round(avgAnnualPrecipInches),
                avgMinTempF: Math.round(avgMin),
                avgMaxTempF: Math.round(avgMax),
                climateType: determineClimateType(avgAnnualPrecipInches, avgMin, avgMax),
            };
        }
    } catch (error) {
        console.error('Climate data fetch failed:', error);
    }

    // Fallback estimates based on latitude
    return {
        avgAnnualRainfallInches: lat > 40 ? 40 : lat > 30 ? 50 : 35,
        avgMinTempF: lat > 40 ? 20 : lat > 30 ? 35 : 45,
        avgMaxTempF: lat > 40 ? 75 : lat > 30 ? 85 : 90,
        climateType: 'temperate',
    };
}

function determineClimateType(rainfall: number, minTemp: number, maxTemp: number): string {
    if (rainfall < 20) return 'arid';
    if (rainfall < 30) return 'semi-arid';
    if (minTemp < 20) return 'cold continental';
    if (maxTemp > 85 && rainfall > 45) return 'humid subtropical';
    if (maxTemp > 90) return 'hot summer';
    return 'temperate';
}

function estimateSoilType(lat: number, lng: number, rainfall: number): string {
    // Very rough soil type estimation based on geography
    // This is a simplification - real soil data would come from NRCS/Web Soil Survey

    if (rainfall < 20) return 'sandy';
    if (lat > 45 && lng < -100) return 'loamy'; // Northern plains
    if (lat < 35 && lng > -95) return 'clay'; // Southeast
    if (lng < -115) return 'sandy'; // Southwest desert
    if (lng > -80 && lat > 38 && lat < 45) return 'loamy'; // Northeast/Mid-Atlantic

    return 'loamy'; // Default
}

function estimateHardinessZone(lat: number): string {
    if (lat >= 45) return '4a';
    if (lat >= 43) return '5a';
    if (lat >= 41) return '5b';
    if (lat >= 39) return '6a';
    if (lat >= 37) return '6b';
    if (lat >= 35) return '7a';
    if (lat >= 33) return '7b';
    if (lat >= 31) return '8a';
    if (lat >= 29) return '8b';
    if (lat >= 27) return '9a';
    if (lat >= 25) return '9b';
    return '10a';
}
