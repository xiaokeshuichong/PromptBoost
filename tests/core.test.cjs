const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../core.js");

test("extracts unique variables from prompts", () => {
  assert.deepEqual(core.extractVariableNames("{{name}} / {{ name }} / {{topic}}"), ["name", "topic"]);
});

test("fills known variables and preserves unresolved placeholders", () => {
  assert.equal(core.fillVariables("Hello {{name}}, {{missing}}", { name: "PromptBoost" }), "Hello PromptBoost, {{missing}}");
});

test("adapts one workflow for all supported providers", () => {
  const workflow = { name: "Review", category: "Dev", description: "Context", prompt: "Review {{code}}", variables: { code: "diff" }, tags: ["quality"] };
  for (const provider of core.PROVIDER_KEYS) {
    const output = core.adaptPrompt(provider, workflow);
    assert.ok(output.includes("diff"));
    assert.ok(output.length > workflow.prompt.length);
  }
});

test("normalizes invalid step providers", () => {
  const step = core.normalizeStep({ name: "A", provider: "unknown" }, 0, prefix => `${prefix}-test`);
  assert.equal(step.provider, "codex");
  assert.equal(step.id, "step-test");
});

test("collects variables from base prompt, step prompts and conditions", () => {
  const workflow = { prompt: "{{base}}", steps: [{ prompt: "{{step}}", condition: "{{guard}}" }] };
  assert.deepEqual(core.collectWorkflowVariableNames(workflow), ["base", "step", "guard"]);
});

test("compiles enabled workflow steps in order", () => {
  const workflow = {
    name: "Pipeline",
    prompt: "",
    description: "",
    variables: { topic: "AI" },
    steps: [
      { id: "one", name: "First", provider: "chatgpt", prompt: "Research {{topic}}", outputVariable: "research", condition: "", enabled: true },
      { id: "two", name: "Disabled", provider: "codex", prompt: "Skip", outputVariable: "skip", condition: "", enabled: false }
    ]
  };
  const result = core.compileWorkflow(workflow);
  assert.equal(result.length, 1);
  assert.equal(result[0].name, "First");
  assert.ok(result[0].prompt.includes("AI"));
});

test("accepts current backup schema", () => {
  const result = core.validateImportPayload({ kind: "promptboost-backup", schemaVersion: core.SCHEMA_VERSION, workspaces: [] });
  assert.equal(result.ok, true);
});

test("rejects unknown and future import formats", () => {
  assert.equal(core.validateImportPayload({ kind: "unknown" }).ok, false);
  assert.equal(core.validateImportPayload({ kind: "promptboost-backup", schemaVersion: 999, workspaces: [] }).ok, false);
});

test("rejects templates beyond the workflow step safety limit", () => {
  const workflow = { name: "Too large", steps: Array.from({ length: 101 }, () => ({})) };
  const result = core.validateImportPayload({ kind: "promptboost-template", schemaVersion: 2, workflow });
  assert.equal(result.ok, false);
});
