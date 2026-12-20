import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { generate, loadKnowledge } from "./generator.ts";

const story = process.argv.slice(2).join(" ").trim();
if (!story) {
  console.error('Usage: npm run generate -- "As a customer I want to ..."');
  process.exit(1);
}

const here = dirname(fileURLToPath(import.meta.url));
const knowledge = loadKnowledge(join(here, "..", "data", "knowledge.json"));
const result = generate(story, knowledge);

console.log("Retrieved context (TF-IDF):");
for (const r of result.retrieved) console.log(`  ${r.score.toFixed(3)}  ${r.id} — ${r.title}`);
console.log("\n--- Generated BDD (.feature) ---\n");
console.log(result.gherkin);
console.log("\n--- Generated Playwright skeleton ---\n");
console.log(result.playwright);
