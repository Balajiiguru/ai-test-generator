/**
 * Minimal TF-IDF vector search — the "retrieval" half of RAG,
 * with zero dependencies and no API keys.
 * Swap this for embeddings (e.g. a vector DB) in production;
 * the generator interface stays the same.
 */

export interface Document {
  id: string;
  title: string;
  text: string;
}

export interface ScoredDocument {
  document: Document;
  score: number;
}

const STOP_WORDS = new Set([
  "a", "an", "the", "i", "to", "so", "that", "can", "my", "me", "as",
  "want", "user", "with", "and", "or", "of", "in", "on", "is", "it",
]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t));
}

export class TfIdfIndex {
  private docs: Document[];
  private idf: Map<string, number>;
  private vectors: Map<string, number>[];

  constructor(docs: Document[]) {
    this.docs = docs;
    const df = new Map<string, number>();
    const tokenized = docs.map((d) => tokenize(d.text));
    for (const tokens of tokenized) {
      for (const term of new Set(tokens)) df.set(term, (df.get(term) ?? 0) + 1);
    }
    this.idf = new Map(
      [...df].map(([term, count]) => [term, Math.log((docs.length + 1) / (count + 1)) + 1]),
    );
    this.vectors = tokenized.map((tokens) => this.vectorize(tokens));
  }

  private vectorize(tokens: string[]): Map<string, number> {
    const tf = new Map<string, number>();
    for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
    const vec = new Map<string, number>();
    for (const [term, count] of tf) {
      vec.set(term, (count / tokens.length) * (this.idf.get(term) ?? 1));
    }
    return vec;
  }

  search(query: string, topK = 3): ScoredDocument[] {
    const qVec = this.vectorize(tokenize(query));
    const qNorm = Math.sqrt([...qVec.values()].reduce((s, v) => s + v * v, 0)) || 1;
    return this.docs
      .map((document, i) => {
        const vec = this.vectors[i];
        let dot = 0;
        for (const [term, v] of qVec) dot += v * (vec.get(term) ?? 0);
        const dNorm = Math.sqrt([...vec.values()].reduce((s, v) => s + v * v, 0)) || 1;
        return { document, score: dot / (qNorm * dNorm) };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }
}
