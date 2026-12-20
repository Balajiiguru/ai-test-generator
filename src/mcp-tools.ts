import { readFileSync } from "node:fs";

export type Control = { role: string; name: string };
export type Criterion = {
  id: string; text: string; kind: "positive" | "negative" | "regression" | "edge";
  priority: "high" | "medium"; input: string; expected: string;
};
export type Fixture = {
  jira: { key: string; summary: string; story: string; acceptanceCriteria: Criterion[] };
  figma: { id: string; screen: string; controls: (Control & { id: string })[] };
  github: { ref: string; changedFiles: string[]; behaviors: { criterion: string; ref: string; note: string }[] };
  playwright: { ref: string; route: string; states: { criterion: string; observations: Control[] }[] };
};
export type ToolName = "jira.get_issue" | "figma.get_design" | "github.get_change_context" | "playwright.get_snapshot";
export type ToolData = { "jira.get_issue": Fixture["jira"]; "figma.get_design": Fixture["figma"];
  "github.get_change_context": Fixture["github"]; "playwright.get_snapshot": Fixture["playwright"] };
export type Trace = { tool: ToolName; source: string; mode: "fixture"; action: "read" };
export interface ContextTools {
  call<K extends ToolName>(name: K, issue: string): Promise<ToolData[K]>;
  trace: Trace[];
}
export const toolCatalog = [
  { name: "jira.get_issue", description: "Read synthetic story and acceptance criteria" },
  { name: "figma.get_design", description: "Read synthetic design controls and labels" },
  { name: "github.get_change_context", description: "Read synthetic changed files and behaviors" },
  { name: "playwright.get_snapshot", description: "Read synthetic accessibility observations" },
] as const;

export function loadFixture(): Fixture {
  return JSON.parse(readFileSync(new URL("../data/mcp-checkout.json", import.meta.url), "utf8"));
}

/** Local mock dispatcher; no transport, SDK, network, auth, browser or write tools. */
export class MockContextTools implements ContextTools {
  readonly trace: Trace[] = [];
  private fixture: Fixture;
  constructor(fixture: Fixture = loadFixture()) { this.fixture = structuredClone(fixture); }
  async call<K extends ToolName>(name: K, issue: string): Promise<ToolData[K]> {
    if (issue !== this.fixture.jira.key) throw new Error("Unknown synthetic issue: " + issue);
    const f = this.fixture;
    const mapping: ToolData = {
      "jira.get_issue": f.jira, "figma.get_design": f.figma,
      "github.get_change_context": f.github, "playwright.get_snapshot": f.playwright,
    };
    if (!Object.hasOwn(mapping, name)) throw new Error("Tool is not allowed in offline mode");
    const refs: Record<ToolName, string> = {
      "jira.get_issue": f.jira.key, "figma.get_design": f.figma.id,
      "github.get_change_context": f.github.ref, "playwright.get_snapshot": f.playwright.ref,
    };
    this.trace.push({tool:name, source:refs[name], mode:"fixture", action:"read"});
    return structuredClone(mapping[name]);
  }
}
