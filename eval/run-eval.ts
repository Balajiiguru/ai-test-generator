/**
 * Golden-dataset eval: does retrieval pick the right flow,
 * and does the generated scenario contain the required parts?
 * This is the same idea as DeepEval/Waza suites, kept dependency-free.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { generate, loadKnowledge } from "../src/generator.ts";

const here = dirname(fileURLToPath(import.meta.url));
const knowledge = loadKnowledge(join(here, "..", "data", "knowledge.json"));
const golden = JSON.parse(readFileSync(join(here, "golden.json"), "utf8")) as {
  story: string;
  expectedTopId: string;
  mustContain: string[];
}[];

let passed = 0;
for (const c of golden) {
  const out = generate(c.story, knowledge);
  const topOk = out.retrieved[0]?.id === c.expectedTopId;
  const contentOk = c.mustContain.every((s) => out.gherkin.includes(s));
  const ok = topOk && contentOk;
  if (ok) passed++;
  console.log(`${ok ? "PASS" : "FAIL"}  top=${out.retrieved[0]?.id ?? "none"} expected=${c.expectedTopId}  "${c.story.slice(0, 60)}..."`);
}
console.log(`\nEval: ${passed}/${golden.length} passed (${Math.round((passed / golden.length) * 100)}%)`);
process.exit(passed === golden.length ? 0 : 1);
