import 'dotenv/config';
import aiService from './src/services/aiService.js';

async function test() {
  console.log("Testing generation...");
  try {
    const res = await aiService.generateComponent(
      "Create a simple red button component",
      "llama-3.3-70b-versatile",
      { previousComponents: [], chatHistory: [] },
      null
    );
    console.log("Success! Data:", res.data ? "Received data payload" : res.data);
  } catch (err) {
    console.error("CRITICAL FAILURE:", err);
  }
}

test();
