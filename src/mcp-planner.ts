import type { ContextTools, Control, Criterion, Trace } from "./mcp-tools.ts";

export type Step = { action: "Navigate" | "Fill" | "Click" | "Verify"; target: string; value?: string; expected?: string; evidence: string[] };
export type TestCase = { id: string; criterion: string; title: string; kind: Criterion["kind"]; priority: Criterion["priority"];
  status: "draft" | "needs-clarification"; evidence: string[]; steps: Step[]; gaps: string[] };
export type Plan = { issue: string; title: string; mode: "offline-fixtures"; verdict: "review-required";
  cases: TestCase[]; coverage: { planned: number; total: number }; trace: Trace[]; changedFiles: string[] };

const same = (a: Control, b: Control) => a.role === b.role && a.name === b.name;
const controls = {
  input: {role:"textbox", name:"Discount code"}, apply: {role:"button", name:"Apply code"},
  remove: {role:"button", name:"Remove code"}, status: {role:"status", name:"Discount feedback"},
  total: {role:"region", name:"Order summary"},
};
const locator = (c: Control) => c.role + ' "' + c.name + '"';

/** Evidence-first planning baseline. Unverified or ambiguous flows stay blocked. */
export async function planTests(issue: string, tools: ContextTools): Promise<Plan> {
  const start = tools.trace.length;
  const jira = await tools.call("jira.get_issue", issue);
  const [design, change, snapshot] = await Promise.all([
    tools.call("figma.get_design", issue), tools.call("github.get_change_context", issue),
    tools.call("playwright.get_snapshot", issue),
  ]);
  const cases: TestCase[] = jira.acceptanceCriteria.map((ac) => {
    const behavior = change.behaviors.find(b => b.criterion === ac.id);
    const state = snapshot.states.find(s => s.criterion === ac.id);
    const jiraRef = jira.key + "#" + ac.id;
    const runtimeRef = snapshot.ref + "#" + ac.id;
    const references = [jiraRef, design.id, change.ref, runtimeRef];
    const required = ac.kind === "regression" ? [controls.input, controls.apply, controls.remove, controls.total]
      : [controls.input, controls.apply, controls.status, controls.total];
    const gaps: string[] = [];
    if (!behavior) gaps.push("No corresponding implementation evidence.");
    if (!state) gaps.push("No matching accessibility snapshot.");
    if (ac.kind === "edge") gaps.push("Guest eligibility rules need product clarification.");
    for (const c of required) {
      if (!design.controls.some(d => same(d,c))) gaps.push("Missing design control: " + locator(c));
      if (state && !state.observations.some(o => same(o,c))) gaps.push("Missing observed control: " + locator(c));
    }
    const result: TestCase = {id:"TC-" + ac.id.slice(3), criterion:ac.id, title:ac.text,
      kind:ac.kind, priority:ac.priority, status:gaps.length ? "needs-clarification" : "draft",
      evidence:[jiraRef, ...(behavior ? [change.ref + ":" + behavior.ref] : []),
        design.id, ...(state ? [runtimeRef] : [])], steps:[], gaps};
    if (gaps.length) return result;
    const evidence = [references[0], references[1], references[3]];
    result.steps = [
      {action:"Navigate", target:snapshot.route, evidence:[runtimeRef]},
      {action:"Fill", target:locator(controls.input), value:ac.input, evidence},
      {action:"Click", target:locator(controls.apply), evidence},
    ];
    if (ac.kind === "regression") result.steps.push({action:"Click", target:locator(controls.remove), evidence});
    else result.steps.push({action:"Verify", target:locator(controls.status),
      expected:ac.expected.split("; ")[0], evidence});
    result.steps.push({action:"Verify", target:locator(controls.total),
      expected:ac.expected.split("; ").at(-1), evidence});
    return result;
  });
  return {issue:jira.key, title:jira.summary, mode:"offline-fixtures", verdict:"review-required",
    cases, coverage:{planned:cases.filter(c=>c.status==="draft").length,total:cases.length},
    trace:tools.trace.slice(start),changedFiles:change.changedFiles};
}

export function renderPlan(plan: Plan): string {
  const out = ["# Test design: " + plan.issue + " — " + plan.title, "",
    "**Mode:** synthetic fixtures only · **Verdict:** human review required · **Execution:** not performed", "",
    "## Acceptance-criteria coverage", "", "| AC | Test | Priority | Status |", "|---|---|---|---|",
    ...plan.cases.map(c => "| " + [c.criterion,c.id,c.priority,c.status].join(" | ") + " |"),
    "", "Planned: " + plan.coverage.planned + "/" + plan.coverage.total + " (not execution coverage).", "",
    "## Evidence and test steps"];
  for (const c of plan.cases) {
    out.push("", "### " + c.id + " · " + c.title, "", "Evidence: " + c.evidence.map(e=>"\`"+e+"\`").join(", "), "");
    if (c.gaps.length) out.push("**Needs clarification**", ...c.gaps.map(g=>"- "+g));
    else {
      out.push("| Action | Target | Input / expected |", "|---|---|---|",
        ...c.steps.map(s=>"| "+[s.action,s.target,s.value ?? s.expected ?? "—"].join(" | ")+" |"));
    }
  }
  out.push("", "## Tool audit trail", "", ...plan.trace.map(t=>"- "+t.tool+" → "+t.source+" (fixture read)"), "");
  return out.join("\n");
}
