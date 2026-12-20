# AI Test Generator

**From user stories to grounded test scenarios — with measurable retrieval quality.**

TypeScript · TF-IDF · BDD / Gherkin · Playwright · Golden-dataset evaluation

A personal engineering project exploring how retrieval-augmented generation (RAG) patterns can improve test design. The prototype retrieves relevant examples from a reusable knowledge base and generates a reviewable test draft. It runs entirely offline, with no API keys, external services or runtime dependencies.

## Why I built this

Quality engineering teams spend time repeatedly translating requirements into similar test scenarios. I wanted to explore a more systematic approach: reuse existing domain knowledge, make retrieval transparent, and evaluate the resulting output rather than relying on intuition alone.

## How it works

```mermaid
flowchart LR
    A[User story] --> B[TF-IDF retrieval]
    K[(Sample flow library)] --> B
    B --> C[Ranked context]
    C --> D[Deterministic generator]
    D --> E[Gherkin scenarios]
    D --> F[Playwright skeleton]
    C --> G[Golden dataset eval]
    E --> G
```

| Capability | Implementation |
|---|---|
| Retrieval | TF-IDF and cosine similarity; top three positive-scoring matches |
| Generation | Context-grounded templates for happy, related and negative paths |
| Traceability | Retrieved flow IDs, titles and similarity scores |
| Evaluation | Five golden scenarios checking top-ranked retrieval and required output content |
| Reliability | Four unit tests covering tokenization, ranking, generation and unrelated queries |

## Try it locally

Prerequisite: Node.js 22.18+ (or Node.js 24 LTS recommended). No package installation or credentials required.

```bash
git clone https://github.com/Balajiiguru/ai-test-generator.git
cd ai-test-generator
npm run demo
npm run generate -- "As a shopper I want to checkout and pay for my cart"
npm run eval
npm test
```

## Example

**Input:** As a customer I want to reset my password so that I can regain access to my account.

**Retrieved flow:** Password reset (`auth-password-reset`)

```gherkin
Feature: Reset My Password
  Scenario: Password reset flow (happy path)
    Given the user is on the forgot-password page
    When the user requests a password reset link by email
    Then a reset link is sent and the new password allows sign-in
```

See the [sample feature](examples/output.feature) and [sample knowledge base](data/knowledge.json).

## Evaluation strategy

The [eval runner](eval/run-eval.ts) checks whether the expected flow ranks first and whether the generated Gherkin contains required text. A failing golden case produces a nonzero exit code, making the runner suitable for a CI quality gate. The dataset is intentionally small; these checks are a baseline, not evidence of production accuracy or complete semantic correctness.

## Project structure

| Path | Responsibility |
|---|---|
| [src/tfidf.ts](src/tfidf.ts) | Retrieval index and similarity ranking |
| [src/generator.ts](src/generator.ts) | Scenario and test skeleton generation |
| [src/cli.ts](src/cli.ts) | Command-line interface |
| [data/](data/) | Generic sample flows |
| [eval/](eval/) | Golden dataset and evaluation runner |
| [test/](test/) | Unit tests |

## Design trade-offs & next steps

This is an offline RAG-style baseline, not an LLM-powered application yet. Deterministic generation makes it reproducible and easy to evaluate. TF-IDF is explainable but cannot reliably match paraphrases without shared vocabulary. The generated Playwright code is a starting skeleton, not an executable end-to-end test: application-specific actions and meaningful assertions still need to be implemented and reviewed.

Potential extensions:
- Hybrid keyword and embedding retrieval, with reranking and relevance thresholds.
- LLM-based generation with structured output, grounding checks and explicit abstention for missing context.
- Evaluation of semantic correctness, scenario coverage and unsupported assertions on a larger dataset.
- Page-object-aware Playwright generation and CI execution.

## Data and security

The included sample flows are generic examples. No API keys or service credentials are needed for this demonstration. Keep real customer data, internal URLs, local environment files and credentials out of the repository.

## License

[MIT](LICENSE) · Balaji Gurumurthy
