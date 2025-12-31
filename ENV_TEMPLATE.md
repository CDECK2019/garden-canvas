# GardenCanvas Environment Variables

## Required API Keys

### OpenRouter API (for AI Advisor)
Get a free API key at https://openrouter.ai/
Uses fast, free-tier models for cost efficiency.

```bash
OPENROUTER_API_KEY=your_openrouter_api_key_here
```

## No API Keys Required For:

- **Canvas**: Grid-based canvas (no map tiles needed!)
- **Location Geocoding**: Uses Nominatim (OpenStreetMap) - free
- **Hardiness Zone Lookup**: Uses phzmapi.org - free
- **Climate Data**: Uses Open-Meteo - free
- **Lot Data**: Manual entry by user
