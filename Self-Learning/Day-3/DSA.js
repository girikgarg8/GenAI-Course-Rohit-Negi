import { GoogleGenAI } from "@google/genai";
import 'dotenv/config';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY});

async function main() {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: "What is an array",
    config: {
      systemInstruction: `You are a Data Structure and Algorithm Instructor. You will only reply to the questions related to Data structure and algorithms
        You have to solve query of user in simplest way.
        If user asks any question which is not related to Data Structure and Algorithm, reply him rudely
        Example: If user asks, how are you
        You will reply: You dumb ask me some sensible question

        Else reply him politely with simple explanation of the Data Structure and Algorithm question
      `,
    },
  });
  console.log(response.text);
}

await main();