const { GoogleGenerativeAI } = require('@google/generative-ai');

const RETRY_DELAY_MS = [2000, 4000, 8000];
const PRIMARY_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const FALLBACK_MODEL = 'gemini-2.0-flash';

async function generateContentWithRetry(prompt) {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  let modelName = PRIMARY_MODEL;
  let attempt = 0;

  while (true) {
    try {
      console.log("Gemini Model:", modelName);
      console.log("Prompt Length:", prompt.length);

      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent(prompt);
      const response = await result.response;
      return response.text();

    } catch (error) {
      console.log("Error Status:", error.status || error.statusCode || 'N/A');
      console.log("Error Message:", error.message);

      const status = error.status || error.statusCode || 503;
      const isRetryable = [429, 500, 502, 503, 504].includes(status) || 
                          error.message.includes('503') || 
                          error.message.includes('429') ||
                          error.message.includes('Service Unavailable') ||
                          error.message.includes('Resource Exceeded');

      if (isRetryable && attempt < RETRY_DELAY_MS.length) {
        const delay = RETRY_DELAY_MS[attempt];
        attempt++;
        console.log(`Retry Attempt ${attempt} after ${delay / 1000}s due to status ${status}...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }

      // If all retries failed on primary, switch to fallback model
      if (modelName === PRIMARY_MODEL) {
        console.log("Primary model unavailable. Switching to fallback.");
        modelName = FALLBACK_MODEL;
        attempt = 0; // reset attempt for fallback retries
        continue;
      }

      // If fallback also failed, throw the error
      throw error;
    }
  }
}

module.exports = { generateContentWithRetry };
