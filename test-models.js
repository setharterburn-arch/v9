const { GoogleGenerativeAI } = require("@google/generative-ai");

// Access API key from env or hardcode for this test script if needed (but env is safer)
// We will rely on loading .env in the run command or assuming user has it exported
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY || '');

async function list() {
    if (!process.env.GOOGLE_API_KEY) {
        console.error("GOOGLE_API_KEY is missing from env");
        return;
    }
    try {
        // There isn't a direct listModels on the client instance in some versions, 
        // but let's try to just hit the API or use a known working model to test connection.
        // Actually, the SDK doesn't always expose listModels easily in the node wrapper.
        // We'll try the common ones.

        const modelsToTest = [
            "gemini-1.5-flash",
            "gemini-1.5-flash-latest",
            "gemini-1.5-flash-001",
            "gemini-1.5-flash-002",
            "gemini-1.5-pro",
            "gemini-pro-vision"
        ];

        console.log("Testing model availability...");

        for (const modelName of modelsToTest) {
            try {
                const model = genAI.getGenerativeModel({ model: modelName });
                // Try a minimal generation to see if it 404s
                const result = await model.generateContent("Hello");
                console.log(`✅ ${modelName} is AVAILABLE. Response: ${result.response.text()}`);
                return; // Found one!
            } catch (e) {
                console.log(`❌ ${modelName} failed: ${e.message.split('\n')[0]}`);
            }
        }

    } catch (error) {
        console.error("Fatal error:", error);
    }
}

list();
