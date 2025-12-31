import { NextRequest, NextResponse } from 'next/server';

interface ChatRequest {
    message: string;
    garden: {
        zone?: string;
        soilType?: string;
        plantCount: number;
        location?: string;
    };
    history?: { role: string; content: string }[];
}

// OpenRouter models optimized for speed and cost
// These are fast, cheap models suitable for gardening advice
const FAST_CHEAP_MODELS = [
    'google/gemini-2.0-flash-exp:free',  // High quality, fast
    'google/gemma-2-9b-it:free',         // Reliable
    'mistralai/mistral-7b-instruct:free', // Good fallback
    'meta-llama/llama-3.1-8b-instruct:free',
    'microsoft/phi-3-mini-128k-instruct:free',
    'huggingfaceh4/zephyr-7b-beta:free',
];

export async function POST(request: NextRequest) {
    try {
        const body: ChatRequest = await request.json();
        const { message, garden, history } = body;

        const apiKey = process.env.OPENROUTER_API_KEY;

        if (!apiKey) {
            return NextResponse.json(
                { error: 'No OpenRouter API key configured. Please set OPENROUTER_API_KEY.' },
                { status: 500 }
            );
        }

        const gardenContext = buildGardenContext(garden);
        const responseText = await callOpenRouter(apiKey, message, gardenContext, history);

        return NextResponse.json({ response: responseText });
    } catch (error) {
        console.error('Chat API error:', error);
        return NextResponse.json(
            { error: 'Failed to process chat request' },
            { status: 500 }
        );
    }
}

function buildGardenContext(garden: ChatRequest['garden']): string {
    const parts: string[] = [];

    if (garden.location) {
        parts.push(`Location: ${garden.location}`);
    }
    if (garden.zone) {
        parts.push(`USDA Hardiness Zone: ${garden.zone}`);
    }
    if (garden.soilType) {
        parts.push(`Soil Type: ${garden.soilType}`);
    }
    parts.push(`Plants in garden: ${garden.plantCount}`);

    return parts.join('\n');
}

async function callOpenRouter(
    apiKey: string,
    message: string,
    gardenContext: string,
    history?: { role: string; content: string }[]
): Promise<string> {
    const systemPrompt = `You are an expert horticultural advisor for GardenCanvas, a garden planning application. You provide helpful, accurate advice about:
- Plant selection based on hardiness zones, soil, and sunlight
- Garden design and plant placement
- Pest and disease management
- Seasonal gardening tips
- Companion planting

Current garden context:
${gardenContext}

Be concise but thorough. If you don't have enough information about the garden, ask clarifying questions. Always consider the user's specific zone and conditions when making recommendations.`;

    const messages = [
        { role: 'system', content: systemPrompt },
    ];

    if (history) {
        for (const msg of history) {
            messages.push({
                role: msg.role === 'user' ? 'user' : 'assistant',
                content: msg.content,
            });
        }
    }

    messages.push({ role: 'user', content: message });

    let lastError = null;

    // Iterate through models until one works
    for (const model of FAST_CHEAP_MODELS) {
        try {
            console.log(`Attempting AI response with model: ${model}`);

            const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`,
                    'HTTP-Referer': 'https://gardencanvas.app',
                    'X-Title': 'GardenCanvas',
                },
                body: JSON.stringify({
                    model,
                    messages,
                    max_tokens: 1024,
                    temperature: 0.7,
                }),
            });

            if (!response.ok) {
                const errorText = await response.text();
                // Check for 404 (model not found) or 429 (rate limit) to try next model
                if (response.status === 404 || response.status === 429 || response.status >= 500) {
                    console.warn(`Model ${model} failed with ${response.status}. Trying next...`);
                    lastError = new Error(`Model ${model} error: ${errorText}`);
                    continue;
                }
                // For other errors (authorization, bad request), fail immediately
                throw new Error(`OpenRouter API error ${response.status}: ${errorText}`);
            }

            const data = await response.json();
            const content = data.choices?.[0]?.message?.content;

            if (content) {
                return content;
            } else {
                console.warn(`Model ${model} returned empty content. Trying next...`);
                continue;
            }

        } catch (error) {
            console.warn(`Failed to call model ${model}:`, error);
            lastError = error;
            // Continue to next model
        }
    }

    // If we get here, all models failed
    console.error('All AI models failed.', lastError);
    throw lastError || new Error('Failed to generate response from any available model.');
}
