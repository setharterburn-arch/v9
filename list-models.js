const { GoogleGenerativeAI } = require("@google/generative-ai");

// Access API key from env or hardcode for this test script if needed (but env is safer)
// We will rely on loading .env in the run command or assuming user has it exported
/*
* Note: The google-generative-ai Node SDK does not strictly expose a client that has a .listModels() method visible on the top level class in all versions.
* However, we can try to use the underlying API via fetch if the SDK fails us, 
* OR check if we can access the 'modelManager' or similar.
* 
* Actually, the error message SUGGESTS calling ListModels.
* Let's try to use the SDK's model manager or fallback to raw fetch.
*/

async function list() {
    const apiKey = process.env.GOOGLE_API_KEY;
    if (!apiKey) {
        console.error("GOOGLE_API_KEY is missing from env");
        return;
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;

    try {
        console.log("Fetching models from:", url.replace(apiKey, "HIDDEN_KEY"));
        const response = await fetch(url);
        const data = await response.json();

        if (data.models) {
            console.log("✅ Models available to this key:");
            data.models.forEach(m => console.log(` - ${m.name} (${m.supportedGenerationMethods})`));
        } else {
            console.error("❌ Failed to list models:", JSON.stringify(data, null, 2));
        }

    } catch (error) {
        console.error("Fatal fetch error:", error);
    }
}

list();
