const axios = require('axios');

const API_KEY = 'tcg_68414ccaf8ae46a481d90e3947068e33';
const BASE_URL = 'https://api.justtcg.com/v1';

async function test() {
    try {
        console.log("Querying JustTCG for 'Duskull'...");
        const res = await axios.get(`${BASE_URL}/cards`, {
            params: { q: 'Duskull', limit: 1 },
            headers: { 'x-api-key': API_KEY }
        });

        console.log("Status:", res.status);
        // Print the first result structure in detail
        console.dir(res.data.data?.[0] || res.data, { depth: null });

    } catch (e) {
        console.error("Error:", e.response ? e.response.data : e.message);
    }
}

test();
