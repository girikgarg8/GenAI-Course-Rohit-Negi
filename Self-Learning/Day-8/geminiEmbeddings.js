import "dotenv/config";
import { Embeddings } from "@langchain/core/embeddings";
import { GoogleGenAI } from "@google/genai";

export function getGoogleApiKey() {
    return process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Embeddings via `@google/genai` so vectors match Pinecone indexing (same model + dimensionality). */
export class GeminiGenAiEmbeddings extends Embeddings {
    /**
     * @param {{
     *   apiKey?: string;
     *   model?: string;
     *   dimensions?: number;
     *   batchSize?: number;
     *   pauseMsBetweenBatches?: number;
     * }} [fields]
     */
    constructor(fields = {}) {
        super(fields);
        this.apiKey = fields.apiKey ?? getGoogleApiKey();
        if (!this.apiKey) {
            throw new Error("Set GEMINI_API_KEY or GOOGLE_API_KEY in .env");
        }
        this.model = fields.model ?? "gemini-embedding-001";
        this.dimensions = fields.dimensions ?? 768;
        this.client = new GoogleGenAI({ apiKey: this.apiKey });
        this.batchSize =
            fields.batchSize ?? (Number(process.env.EMBED_BATCH_SIZE) || 40);
        this.pauseMsBetweenBatches =
            fields.pauseMsBetweenBatches ??
            (Number(process.env.EMBED_BATCH_PAUSE_MS) || 35_000);
    }

    /** @param {string} document */
    async embedQuery(document) {
        const text = document.replace(/\n/g, " ");
        const res = await this.client.models.embedContent({
            model: this.model,
            contents: [text],
            config: { outputDimensionality: this.dimensions },
        });
        const values = res.embeddings?.[0]?.values;
        if (!values?.length) {
            throw new Error("embedContent returned no vector for query");
        }
        return values;
    }

    /** @param {string[]} documents */
    async embedDocuments(documents) {
        const normalized = documents.map((d) => d.replace(/\n/g, " "));
        const all = [];
        for (let i = 0; i < normalized.length; i += this.batchSize) {
            const slice = normalized.slice(i, i + this.batchSize);
            const res = await this.client.models.embedContent({
                model: this.model,
                contents: slice,
                config: { outputDimensionality: this.dimensions },
            });
            const batch = (res.embeddings ?? []).map((e) => e.values ?? []);
            if (batch.length !== slice.length) {
                throw new Error(
                    `Embedding batch size mismatch: expected ${slice.length}, got ${batch.length}`
                );
            }
            for (let j = 0; j < batch.length; j++) {
                if (!batch[j].length) {
                    throw new Error(`Empty embedding at document index ${i + j}`);
                }
            }
            all.push(...batch);
            const hasMore = i + this.batchSize < normalized.length;
            if (hasMore && this.pauseMsBetweenBatches > 0) {
                await sleep(this.pauseMsBetweenBatches);
            }
        }
        return all;
    }
}
