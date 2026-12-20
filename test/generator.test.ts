import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { generate, loadKnowledge } from "../src/generator.ts";
import { TfIdfIndex, tokenize } from "../src/tfidf.ts";

const here = dirname(fileURLToPath(import.meta.url));
const knowledge = loadKnowledge(join(here, "..", "data", "knowledge.json"));

test("tokenize drops stop words", () => {
  assert.deepEqual(tokenize("As a user I want to login"), ["login"]);
});

test("retrieval ranks password reset first for a reset story", () => {
  const out = generate("As a customer I want to reset my password", knowledge);
  assert.equal(out.retrieved[0].id, "auth-password-reset");
});

test("generated gherkin has feature, steps and a negative path", () => {
  const out = generate("As a shopper I want to checkout and pay", knowledge);
  assert.match(out.gherkin, /Feature:/);
  assert.match(out.gherkin, /Given/);
  assert.match(out.gherkin, /Negative path/);
  assert.match(out.playwright, /@playwright\/test/);
});

test("tf-idf returns no hits for unrelated text", () => {
  const idx = new TfIdfIndex([{ id: "x", title: "Login", text: "login credentials" }]);
  assert.equal(idx.search("quantum bananas").length, 0);
});
