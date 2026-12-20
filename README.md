# AI Test Generator

Turn a user story into a Playwright-ready BDD scenario using retrieval-augmented generation (RAG) — **with no API keys and no dependencies**.

> Personal learning POC, built while learning RAG and AI evals. It retrieves the closest known flows from a small knowledge base, grounds generation on that context, and validates output with a golden-dataset eval. A production version would swap TF-IDF for embeddings + a vector store (hybrid search + reranking) and the deterministic generator for an LLM; the interfaces here are shaped for that swap.

## Problem

Testers rewrite the same login / checkout / reset scenarios for every story. A generator grounded in your existing flow library produces a consistent first draft — happy path, related flows, and a negative path — in seconds.

## Architecture

```
user story ──► TF-IDF retrieval (src/tfidf.ts) ──► top-k known flows (data/knowledge.json)
                                                        │
                                                        ▼
                                          generator (src/generator.ts)
                                                        │
                                    ┌───────────────────┴───────────────────┐
                                    ▼                                       ▼
                          BDD .feature scenario                  Playwright test skeleton
```

- `src/tfidf.ts` — dependency-free TF-IDF + cosine similarity vector search
- `src/generator.ts` — retrieval + grounded generation
- `eval/` — golden dataset + eval runner (retrieval accuracy + required-content checks)
- `test/` — `node:test` unit tests

## Quickstart

Requires Node.js ≥ 22.6 (runs TypeScript natively). Nothing to install.

```bash
npm run demo
npm run generate -- "As a shopper I want to checkout and pay for my cart"
npm run eval
npm test
```

## Demo output

```text
Retrieved context (TF-IDF):
  0.640  auth-password-reset — Password reset flow

--- Generated BDD (.feature) ---

Feature: Reset My Password
  # Source story: As a customer I want to reset my password so that I can regain access to my account

  Scenario: Password reset flow (happy path)
    Given the user is on the forgot-password page
    When the user requests a password reset link by email
    Then a reset link is sent and the new password allows sign-in
  ...
  Scenario: Negative path
    ...
```

See [`examples/output.feature`](examples/output.feature) for a full sample.

## Evals

`npm run eval` runs 5 golden cases: retrieval must rank the expected flow first and the generated scenario must contain required steps. This is the same discipline as DeepEval / Waza suites — measure the generator, don't eyeball it.

## Roadmap

- Embeddings + hybrid search (vector + keyword) with reranking
- LLM generation grounded on retrieved context, with hallucination checks
- Page-object-aware Playwright code generation

## License

MIT
