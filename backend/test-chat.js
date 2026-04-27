import ai from './src/services/aiService.js';
import dotenv from 'dotenv';
dotenv.config();

async function run() {
  try {
    const result = await ai.chatResponse("Hello world!");
    console.log("SUCCESS:", JSON.stringify(result, null, 2));
  } catch (error) {
    console.error("DEBUG CRASH:", error);
  }
}
run();
