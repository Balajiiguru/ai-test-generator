import { readFileSync } from "node:fs";
import { TfIdfIndex } from "./tfidf.ts";

export interface KnowledgeEntry {
  id: string;
  title: string;
  keywords: string[];
  given: string;
  when: string;
  then: string;
}

export interface GeneratedScenario {
  feature: string;
  retrieved: { id: string; title: string; score: number }[];
  gherkin: string;
  playwright: string;
}

export function loadKnowledge(path: string): KnowledgeEntry[] {
  return JSON.parse(readFileSync(path, "utf8")) as KnowledgeEntry[];
}

function titleCase(s: string): string {
  return s.replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Retrieve the closest known flows for a user story (RAG retrieval),
 * then generate a BDD scenario + Playwright test skeleton (generation).
 * In production the generation step is an LLM grounded on the retrieved
 * context; here it is deterministic so the demo runs anywhere, offline.
 */
export function generate(story: string, knowledge: KnowledgeEntry[]): GeneratedScenario {
  const index = new TfIdfIndex(
    knowledge.map((k) => ({
      id: k.id,
      title: k.title,
      text: `${k.title} ${k.keywords.join(" ")} ${k.given} ${k.when} ${k.then}`,
    })),
  );
  const hits = index.search(story, 3);
  const byId = new Map(knowledge.map((k) => [k.id, k]));
  const matched = hits.map((h) => byId.get(h.document.id)!).filter(Boolean);

  const feature = titleCase(story.replace(/^as an?\s+\w+\s+i want to\s+/i, "").split(/\s+so that\s+/i)[0].trim()) || "Generated feature";
  const primary = matched[0];

  const scenarios = matched.map((m, i) =>
    [
      `  Scenario: ${m.title}${i === 0 ? " (happy path)" : " (related flow)"}`,
      `    Given ${m.given}`,
      `    When ${m.when}`,
      `    Then ${m.then}`,
    ].join("\n"),
  );

  const gherkin = [
    `Feature: ${feature}`,
    `  # Source story: ${story}`,
    "",
    ...(scenarios.length ? scenarios : ["  Scenario: TODO — no matching flow retrieved; add knowledge entries"]),
    "",
    "  Scenario: Negative path",
    `    Given ${primary?.given ?? "the user is on the page"}`,
    "    When the user submits invalid input",
    "    Then a clear validation error is shown and no state changes",
  ].join("\n");

  const playwright = [
    `import { test, expect } from "@playwright/test";`,
    "",
    `test.describe("${feature}", () => {`,
    `  test("${primary?.title ?? "happy path"}", async ({ page }) => {`,
    `    // Given ${primary?.given ?? "the user is on the page"}`,
    `    await page.goto("/");`,
    `    // When ${primary?.when ?? "the user performs the action"}`,
    `    // TODO: wire page-object actions for this flow`,
    `    // Then ${primary?.then ?? "the expected result is shown"}`,
    `    await expect(page).toHaveTitle(/.+/);`,
    `  });`,
    `});`,
  ].join("\n");

  return {
    feature,
    retrieved: hits.map((h) => ({ id: h.document.id, title: h.document.title, score: Number(h.score.toFixed(3)) })),
    gherkin,
    playwright,
  };
}
