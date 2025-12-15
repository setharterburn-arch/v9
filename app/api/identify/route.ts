import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';
import { prisma } from '@/lib/prisma';
import { GoogleGenerativeAI } from '@google/generative-ai';

const JUSTTCG_BASE_URL = 'https://api.justtcg.com/v1';
const API_KEY = 'tcg_68414ccaf8ae46a481d90e3947068e33'; // Restored original key

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY || '');

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { image, userId } = body; // Expects base64 image

        // 1. Check User & Limits (Relaxed for Dev)
        if (userId) {
            const user = await prisma.user.findUnique({ where: { id: userId } });
            if (user) {
                await prisma.user.update({
                    where: { id: userId },
                    data: { scansUsed: { increment: 1 } }
                });
            }
        }

        if (!process.env.GOOGLE_API_KEY) {
            return NextResponse.json({ error: 'Server Error: GOOGLE_API_KEY not configured' }, { status: 500 });
        }

        // 2. Ask Gemini to Identify the Card
        // Clean base64 string (remove data:image/jpeg;base64, prefix if present)
        const base64Data = image.replace(/^data:image\/\w+;base64,/, "");

        // Use 'gemini-flash-lite-latest'
        // 'gemini-2.0-flash' had limit 0. 'gemini-flash-latest' had limit 20.
        // 'Lite' models are designed for high throughput and should have standard free tier limits.
        const model = genAI.getGenerativeModel({ model: "gemini-flash-lite-latest" });
        const prompt = "Identify this TCG card. Return ONLY a JSON object with keys: 'name' (card name), 'set' (set name if visible), and 'number' (card number like 058/102). Example: {\"name\": \"Pikachu\", \"set\": \"Base Set\", \"number\": \"58/102\"}. Do not include markdown formatting.";

        let result;
        let retries = 0;
        const maxRetries = 3;

        while (retries < maxRetries) {
            try {
                result = await model.generateContent([
                    prompt,
                    { inlineData: { data: base64Data, mimeType: "image/jpeg" } }
                ]);
                break; // Success
            } catch (error: any) {
                if (error.message?.includes('429') || error.status === 429) {
                    retries++;
                    console.log(`Gemini 429 Rate Limit. Retrying (${retries}/${maxRetries}) in ${retries * 2}s...`);
                    if (retries >= maxRetries) throw error;
                    await new Promise(resolve => setTimeout(resolve, retries * 2000));
                } else {
                    throw error;
                }
            }
        }

        const responseText = result?.response.text() || "";
        console.log("Gemini Response:", responseText);

        let cardName = "";
        let parsed: any = {};

        try {
            // sanitize markdown code blocks if any
            const jsonStr = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
            parsed = JSON.parse(jsonStr);
            cardName = parsed.name;
        } catch (e) {
            console.error("Failed to parse Gemini JSON", e);
            // Fallback: try to use the raw text as name if short enough
            cardName = responseText.substring(0, 50).trim();
        }

        if (!cardName) {
            return NextResponse.json({ error: 'Could not identify card from image' }, { status: 400 });
        }

        // 3. Search Logic (Local Database)
        // We now query our local 'PokemonCard' table for instant, accurate results.

        let localCandidate = null;
        let source = 'LOCAL_DB_NAME_ONLY';

        // 3a. Exact Match: Name + Number (Best Accuracy)
        if (parsed.number) {
            // Strip leading zeros for lookup ("018" -> "18") matches standard DB format
            const numberPart = parsed.number.split('/')[0].replace(/^0+/, '');

            // Try strict match first
            localCandidate = await prisma.pokemonCard.findFirst({
                where: {
                    name: { contains: cardName }, // Fuzzy name allow
                    number: numberPart
                }
            });

            if (localCandidate) {
                source = 'LOCAL_DB_EXACT_NUMBER';
                console.log(`Local DB Exact Match: ${localCandidate.name} #${localCandidate.number}`);
            }
        }

        // 3b. Set Match: Name + Set Name (If number failed/missing)
        if (!localCandidate && parsed.set) {
            localCandidate = await prisma.pokemonCard.findFirst({
                where: {
                    name: { contains: cardName },
                    setName: { contains: parsed.set } // Fuzzy set match
                }
            });
            if (localCandidate) source = 'LOCAL_DB_SET_MATCH';
        }

        // 3c. Fallback: Name Only (Broad)
        if (!localCandidate) {
            localCandidate = await prisma.pokemonCard.findFirst({
                where: {
                    name: { contains: cardName }
                }
            });
        }

        const responseData = localCandidate ? [{
            id: localCandidate.id,
            name: localCandidate.name,
            price: localCandidate.prices ? JSON.parse(localCandidate.prices).holofoil?.market || JSON.parse(localCandidate.prices).normal?.market : null,
            image: localCandidate.largeImage || localCandidate.smallImage,
            set_name: localCandidate.setName,
            set: localCandidate.setId,
            number: localCandidate.number,
            tcgplayerId: null // already in prices/id usually
        }] : [];

        // Attach debug info to the response
        const finalResponse = {
            matches: responseData,
            debug: {
                geminiRaw: parsed,
                searchQuery: `Local DB Lookup: ${cardName} #${parsed.number || '?'}`,
                source: source
            }
        };

        console.log("Sending to client:", JSON.stringify(finalResponse));

        return NextResponse.json(finalResponse);

    } catch (error: any) {
        console.error('API Error:', error);

        if (axios.isAxiosError(error) && error.response) {
            return NextResponse.json({
                error: 'Upstream API Error',
                details: error.response.data,
            }, { status: error.response.status });
        }

        // Return the full error object for debugging
        return NextResponse.json({
            error: 'Internal Server Error',
            message: error.message || 'Unknown Error',
            // Check for GoogleGenerativeAI specific error structure
            details: JSON.stringify(error, Object.getOwnPropertyNames(error)),
        }, { status: 500 });
    }
}
