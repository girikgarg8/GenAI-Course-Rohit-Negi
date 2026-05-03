import 'dotenv/config';
import {GoogleGenAI} from '@google/genai';
import readlineSync from 'readline-sync';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

const ai = new GoogleGenAI({apiKey: GEMINI_API_KEY});

const History = []

async function Chatting(userProblem) {
    History.push({
        role: 'user',
        parts: [{
            text: userProblem
        }]
    })

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: History
    });

    History.push({
        role: 'model',
        parts: [{
            text: response.text
        }]
    })

    console.log("\n")
    console.log(response.text)
}


async function main() {
    const userProblem = readlineSync.question("Ask me anything--> ");
    await Chatting(userProblem);
    main();
}


main();

// async function main() {
//   const response = await ai.models.generateContent({
//     model: 'gemini-2.5-flash',
//     contents: [
//         {
//             role: 'user',
//             parts: [{
//                 text: 'Hi, I am Girik'
//             }]
//         },
//         {
//             role: 'model',
//             parts: [{
//                 text: 'Hello Girik! It is nice to meet you. How can I help you today?'
//             }]
//         },
//         {
//             role: 'user',
//             parts: [{
//                 text: 'What is my name?'
//             }]
//         }
//     ]

//     // contents: 'I am Girik, What is my name?', 

    
//     /* might get converted to tokens like [10,20,30]
//     And then LLM does next token prediction based on these tokens (it would have been pre-trained on some data)
//     So, let's say, next token is 40
//     Next time the input to LLM would be [10,20,30,40], this time again the LLM would do next token prediction
//     And this process would continue
//     */
//   });
//   console.log(response.text);
// }