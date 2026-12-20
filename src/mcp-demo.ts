import { MockContextTools } from "./mcp-tools.ts";
import { planTests, renderPlan } from "./mcp-planner.ts";

const issue = process.argv.slice(2).find(arg => !arg.startsWith("--")) ?? "DEMO-101";
try {
  const plan = await planTests(issue, new MockContextTools());
  console.log(process.argv.includes("--json") ? JSON.stringify(plan,null,2) : renderPlan(plan));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
