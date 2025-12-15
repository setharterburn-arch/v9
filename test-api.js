
const axios = require('axios');

async function test() {
    const key = process.env.POKEMON_TCG_API_KEY;
    console.log(`Key present: ${!!key}`);

    // Test 1: Sets (No Key)
    try {
        console.log("Testing /v2/sets (No Key)...");
        const res = await axios.get('https://api.pokemontcg.io/v2/sets?pageSize=1');
        console.log(`✅ Sets Status: ${res.status}`);
    } catch (e) {
        console.log(`❌ Sets Error: ${e.message} ${e.response?.status}`);
    }

    // Test 2: Cards (No Key)
    try {
        console.log("Testing /v2/cards (No Key)...");
        const res = await axios.get('https://api.pokemontcg.io/v2/cards?pageSize=1');
        console.log(`✅ Cards Status: ${res.status}`);
    } catch (e) {
        console.log(`❌ Cards Error: ${e.message} ${e.response?.status}`);
    }

    // Test 3: Cards (With Key)
    if (key) {
        try {
            console.log("Testing /v2/cards (With Key)...");
            const res = await axios.get('https://api.pokemontcg.io/v2/cards?pageSize=1', {
                headers: { 'X-Api-Key': key }
            });
            console.log(`✅ Auth Cards Status: ${res.status}`);
        } catch (e) {
            console.log(`❌ Auth Cards Error: ${e.message} ${e.response?.status}`);
        }
    }
}

test();
