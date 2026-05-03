import { PDFLoader } from '@langchain/community/document_loaders/fs/pdf';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { Pinecone } from '@pinecone-database/pinecone';
import { PineconeStore } from '@langchain/pinecone';
import { GeminiGenAiEmbeddings, getGoogleApiKey } from './geminiEmbeddings.js';

const GOOGLE_KEY = getGoogleApiKey();

async function indexDocument() {
    const PDF_PATH = './dsa.pdf';
    const pdfLoader = new PDFLoader(PDF_PATH);
    const rawDocs = await pdfLoader.load();

    console.log("PDF Loaded");

    // Chunking
    const textSplitter = new RecursiveCharacterTextSplitter({
        chunkSize: 1000,
        chunkOverlap: 200,
    });
    
    const chunkedDocs = (await textSplitter.splitDocuments(rawDocs)).filter(
        (d) => d.pageContent?.trim().length > 0
    );

    console.log("Chunking completed");

    const embeddings = new GeminiGenAiEmbeddings({
        apiKey: GOOGLE_KEY,
        model: 'gemini-embedding-001',
        dimensions: 768,
    });

    const probe = await embeddings.embedQuery("healthcheck");
    if (!probe?.length) {
        throw new Error(
            "Embeddings API returned an empty vector. Set GEMINI_API_KEY or GOOGLE_API_KEY in .env."
        );
    }
    console.log(`Embedding model OK (${probe.length} dimensions)`);
    if (embeddings.pauseMsBetweenBatches > 0) {
        console.log(
            `Embedding throttle: ${embeddings.batchSize} chunks per request, ${embeddings.pauseMsBetweenBatches}ms pause between batches (free-tier friendly). Set EMBED_BATCH_PAUSE_MS=0 after enabling billing if you want max speed.`
        );
    }

    const pinecone = new Pinecone();
    const pineconeIndex = pinecone.Index(process.env.PINECONE_INDEX_NAME);

    console.log("Pinecone configured");

    // LangChain: chunking, embedding, vector database

    await PineconeStore.fromDocuments(chunkedDocs, embeddings, {
        pineconeIndex,
        maxConcurrency: 5,
    });

    console.log("Data stored succesfully");

}

indexDocument();
