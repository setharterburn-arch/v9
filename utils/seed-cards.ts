
import { PrismaClient } from '@prisma/client';
import axios from 'axios';

const prisma = new PrismaClient();

// GitHub Raw Data Base URL (The "Source of Truth")
const GITHUB_BASE = 'https://raw.githubusercontent.com/PokemonTCG/pokemon-tcg-data/master';

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

async function main() {
    console.log("🌱 Starting Database Seed (via GitHub Raw)...");

    try {
        // 1. Fetch all Sets
        console.log("Fetching Set List...");
        const setsRes = await axios.get(`${GITHUB_BASE}/sets/en.json`);
        const sets = setsRes.data;
        console.log(`✅ Found ${sets.length} sets to import.`);

        let totalImported = 0;

        // 2. Loop through each set and fetch its cards
        for (const set of sets) {
            const setId = set.id;
            console.log(`Downloading Set: ${set.name} (${setId})...`);

            try {
                // Fetch cards for this set
                const cardsRes = await axios.get(`${GITHUB_BASE}/cards/en/${setId}.json`);
                const cards = cardsRes.data; // Array of cards

                if (!cards || cards.length === 0) continue;

                // Insert into DB
                const ops = cards.map((c: any) => {
                    // Extract prices safely
                    const tcgPrices = c.tcgplayer?.prices ? JSON.stringify(c.tcgplayer.prices) : null;

                    return prisma.pokemonCard.upsert({
                        where: { id: c.id },
                        update: {
                            prices: tcgPrices,
                            updatedAt: new Date()
                        },
                        create: {
                            id: c.id,
                            name: c.name,
                            supertype: c.supertype,
                            subtypes: c.subtypes ? JSON.stringify(c.subtypes) : null,
                            hp: c.hp,
                            types: c.types ? JSON.stringify(c.types) : null,
                            setId: set.id, // Use parent loop variable
                            setName: set.name, // Use parent loop variable
                            number: c.number,
                            artist: c.artist,
                            rarity: c.rarity,
                            flavorText: c.flavorText,
                            smallImage: c.images?.small,
                            largeImage: c.images?.large,
                            prices: tcgPrices,
                        }
                    });
                });

                await prisma.$transaction(ops);
                totalImported += cards.length;
                console.log(`   Processed ${cards.length} cards. (Total: ${totalImported})`);

                // Small delay to be polite to GitHub
                await sleep(50);

            } catch (err: any) {
                console.error(`❌ Failed to import set ${setId}: ${err.message}`);
                // Continue to next set
            }
        }

        console.log(`🎉 Seeding Complete! Imported ${totalImported} cards from GitHub.`);

    } catch (error) {
        console.error("❌ Fatal Error:", error);
    } finally {
        await prisma.$disconnect();
    }
}

main();
