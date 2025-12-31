import { NextRequest, NextResponse } from 'next/server';

// USDA Hardiness Zone lookup using phzmapi.org (free API)
// Documentation: https://phzmapi.org/

interface HardinessZoneResponse {
    zone: string;
    coordinates: {
        lat: number;
        lng: number;
    };
    temperature_range: {
        min_f: number;
        max_f: number;
    };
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

    try {
        // Try the phzmapi.org service first
        const response = await fetch(
            `https://phzmapi.org/${lng}/${lat}.json`,
            {
                headers: { 'Accept': 'application/json' },
                next: { revalidate: 86400 } // Cache for 24 hours
            }
        );

        if (response.ok) {
            const data = await response.json();

            return NextResponse.json({
                zone: data.zone,
                coordinates: {
                    lat: parseFloat(lat),
                    lng: parseFloat(lng)
                },
                temperature_range: data.temperature_range || {
                    min_f: getZoneMinTemp(data.zone),
                    max_f: getZoneMaxTemp(data.zone),
                },
            });
        }

        // Fallback: estimate based on latitude (rough approximation)
        const estimatedZone = estimateHardinessZone(parseFloat(lat));

        return NextResponse.json({
            zone: estimatedZone,
            coordinates: {
                lat: parseFloat(lat),
                lng: parseFloat(lng)
            },
            temperature_range: {
                min_f: getZoneMinTemp(estimatedZone),
                max_f: getZoneMaxTemp(estimatedZone),
            },
            estimated: true,
        });
    } catch (error) {
        console.error('Hardiness zone lookup error:', error);

        // Return estimated zone on error
        const estimatedZone = estimateHardinessZone(parseFloat(lat));

        return NextResponse.json({
            zone: estimatedZone,
            coordinates: {
                lat: parseFloat(lat),
                lng: parseFloat(lng)
            },
            temperature_range: {
                min_f: getZoneMinTemp(estimatedZone),
                max_f: getZoneMaxTemp(estimatedZone),
            },
            estimated: true,
        });
    }
}

// Rough estimation of hardiness zone based on latitude (US-centric)
function estimateHardinessZone(lat: number): string {
    // Very rough approximation - zones generally decrease as you go north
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

// Get minimum temperature for a zone
function getZoneMinTemp(zone: string): number {
    const temps: Record<string, number> = {
        '1a': -60, '1b': -55,
        '2a': -50, '2b': -45,
        '3a': -40, '3b': -35,
        '4a': -30, '4b': -25,
        '5a': -20, '5b': -15,
        '6a': -10, '6b': -5,
        '7a': 0, '7b': 5,
        '8a': 10, '8b': 15,
        '9a': 20, '9b': 25,
        '10a': 30, '10b': 35,
        '11a': 40, '11b': 45,
        '12a': 50, '12b': 55,
        '13a': 60, '13b': 65,
    };
    return temps[zone] || 0;
}

// Get maximum temperature for a zone
function getZoneMaxTemp(zone: string): number {
    const temps: Record<string, number> = {
        '1a': -55, '1b': -50,
        '2a': -45, '2b': -40,
        '3a': -35, '3b': -30,
        '4a': -25, '4b': -20,
        '5a': -15, '5b': -10,
        '6a': -5, '6b': 0,
        '7a': 5, '7b': 10,
        '8a': 15, '8b': 20,
        '9a': 25, '9b': 30,
        '10a': 35, '10b': 40,
        '11a': 45, '11b': 50,
        '12a': 55, '12b': 60,
        '13a': 65, '13b': 70,
    };
    return temps[zone] || 10;
}
