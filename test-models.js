require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function listAvailableModels() {
    try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        console.log('🔍 Attempting to list available models...\n');
        
        // Try to list models (if supported)
        const models = await genAI.listModels();
        console.log('✅ Available Models:\n');
        
        for await (const model of models) {
            console.log(`  • ${model.name}`);
        }
    } catch (error) {
        console.error('❌ Error listing models:', error.message);
        console.log('\n📝 Possible solutions:');
        console.log('1. Ensure Gemini API is enabled in Google Cloud Console');
        console.log('2. Create a new API key from Google Cloud Console');
        console.log('3. Set up billing in Google Cloud (required for most models)');
        console.log('4. Check your .env file has GEMINI_API_KEY set correctly');
    }
}

listAvailableModels();
