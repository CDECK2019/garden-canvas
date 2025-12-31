// Google Maps / Places API utilities

let googleMapsLoaded = false;
let loadPromise: Promise<void> | null = null;

export async function loadGoogleMapsAPI(): Promise<void> {
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    if (!apiKey) {
        throw new Error('Google Maps API key is not configured. Please set NEXT_PUBLIC_GOOGLE_MAPS_API_KEY in your environment.');
    }

    if (googleMapsLoaded) {
        return;
    }

    if (loadPromise) {
        return loadPromise;
    }

    loadPromise = new Promise((resolve, reject) => {
        if (typeof window === 'undefined') {
            reject(new Error('Google Maps API can only be loaded in browser'));
            return;
        }

        // Check if already loaded
        if (window.google?.maps?.places) {
            googleMapsLoaded = true;
            resolve();
            return;
        }

        const script = document.createElement('script');
        script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&callback=initGoogleMaps`;
        script.async = true;
        script.defer = true;

        // Define callback
        (window as unknown as Record<string, unknown>).initGoogleMaps = () => {
            googleMapsLoaded = true;
            resolve();
        };

        script.onerror = () => {
            reject(new Error('Failed to load Google Maps API'));
        };

        document.head.appendChild(script);
    });

    return loadPromise;
}

export interface GeocodeResult {
    formattedAddress: string;
    lat: number;
    lng: number;
    placeId: string;
    addressComponents: google.maps.GeocoderAddressComponent[];
}

export async function geocodeAddress(address: string): Promise<GeocodeResult> {
    await loadGoogleMapsAPI();

    return new Promise((resolve, reject) => {
        const geocoder = new google.maps.Geocoder();

        geocoder.geocode({ address }, (results, status) => {
            if (status === google.maps.GeocoderStatus.OK && results && results[0]) {
                const result = results[0];
                resolve({
                    formattedAddress: result.formatted_address,
                    lat: result.geometry.location.lat(),
                    lng: result.geometry.location.lng(),
                    placeId: result.place_id || '',
                    addressComponents: result.address_components || [],
                });
            } else {
                reject(new Error(`Geocoding failed: ${status}`));
            }
        });
    });
}

export async function reverseGeocode(lat: number, lng: number): Promise<GeocodeResult> {
    await loadGoogleMapsAPI();

    return new Promise((resolve, reject) => {
        const geocoder = new google.maps.Geocoder();

        geocoder.geocode({ location: { lat, lng } }, (results, status) => {
            if (status === google.maps.GeocoderStatus.OK && results && results[0]) {
                const result = results[0];
                resolve({
                    formattedAddress: result.formatted_address,
                    lat,
                    lng,
                    placeId: result.place_id || '',
                    addressComponents: result.address_components || [],
                });
            } else {
                reject(new Error(`Reverse geocoding failed: ${status}`));
            }
        });
    });
}
