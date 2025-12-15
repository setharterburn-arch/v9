
const axios = require('axios');

async function check() {
    try {
        console.log("Fetching 1 English Card...");
        const resEn = await axios.get('https://api.tcgdex.net/v2/en/cards?pagination=true&limit=1');
        console.log("English Sample:", JSON.stringify(resEn.data[0] || resEn.data, null, 2));

        console.log("\nFetching 1 Japanese Card...");
        const resJp = await axios.get('https://api.tcgdex.net/v2/jp/cards?pagination=true&limit=1');
        console.log("Japanese Sample:", JSON.stringify(resJp.data[0] || resJp.data, null, 2));

    } catch (e) {
        console.error("Error:", e.message);
    }
}

check();
