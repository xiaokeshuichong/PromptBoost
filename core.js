(function exposePromptBoostCore(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.PromptBoostCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createPromptBoostCore() {
  "use strict";

  const SCHEMA_VERSION = 2;
  const PROVIDERS = Object.freeze({
    codex: Object.freeze({ name: "Codex", mark: "CX", description: "仓库任务、执行步骤与验证导向格式" }),
    claude: Object.freeze({ name: "Claude", mark: "CL", description: "XML 边界与长上下文导向格式" }),
    chatgpt: Object.freeze({ name: "ChatGPT", mark: "GPT", description: "清晰角色、任务与输出结构格式" }),
    deepseek: Object.freeze({ name: "DeepSeek", mark: "DS", description: "中文任务拆解与推理约束格式" })
  });
  const PROVIDER_KEYS = Object.freeze(Object.keys(PROVIDERS));

  function extractVariableNames(prompt) {
    const matches = String(prompt || "").matchAll(/{{\s*([^{}\n]+?)\s*}}/g);
    return [...new Set([...matches].map(match => match[1].trim()).filter(Boolean))];
  }

  function fillVariables(prompt, variables) {
    return String(prompt || "").replace(/{{\s*([^{}\n]+?)\s*}}/g, (full, name) => {
      const key = name.trim();
      const raw = variables?.[key];
      const value = typeof raw === "object" && raw !== null ? raw.value : raw;
      const normalized = String(value ?? "").trim();
      return normalized || `{{${key}}}`;
    });
  }

  function adaptPrompt(provider, workflowLike, promptOverride) {
    const workflow = workflowLike || {};
    const sourcePrompt = promptOverride === undefined ? workflow.prompt : promptOverride;
    const filled = fillVariables(sourcePrompt, workflow.variables);
    const contextLine = workflow.description ? `\n\nContext:\n${workflow.description.trim()}` : "";
    const tagsLine = workflow.tags?.length ? `\n\nTags: ${workflow.tags.join(", ")}` : "";
    if (!filled.trim()) return "";

    if (provider === "claude") {
      return `<workflow>
  <metadata>
    <name>${workflow.name || "Untitled workflow"}</name>
    <category>${workflow.category || "Uncategorized"}</category>
  </metadata>
  <context>${workflow.description || "No additional context provided."}</context>
  <task>
${filled}
  </task>
  <working_rules>
    <rule>Use all relevant context before answering.</rule>
    <rule>State material assumptions and unresolved ambiguity.</rule>
    <rule>Keep the result complete, internally consistent, and directly usable.</rule>
  </working_rules>
</workflow>`;
    }

    if (provider === "chatgpt") {
      return `# Task

${filled}

## Context

${workflow.description || "No additional context provided."}

## Response requirements

- Produce a complete, directly usable result.
- Preserve the stated constraints and terminology.
- Separate confirmed information, assumptions, and open questions when relevant.
- Use clear Markdown structure unless the task requests another format.${tagsLine}`;
    }

    if (provider === "deepseek") {
      return `【任务名称】
${workflow.name || "未命名工作流"}

【任务背景】
${workflow.description || "暂无补充背景。"}

【核心任务】
${filled}

【执行要求】
1. 先识别目标、输入、约束和验收标准。
2. 对关键信息不足之处明确标注，不得编造事实。
3. 给出完整、可直接使用的结果。
4. 需要分步骤时，保持步骤之间逻辑连续并可验证。

【分类与标签】
${workflow.category || "未分类"}${workflow.tags?.length ? ` / ${workflow.tags.join("、")}` : ""}`;
    }

    return `# Objective

${filled}${contextLine}

# Codex execution contract

- Inspect the relevant project context before making changes.
- Preserve existing conventions and avoid unrelated edits.
- Make the smallest complete change that satisfies the task.
- Validate the result with the most relevant available checks.
- Report changed files, verification results, and any remaining risk.
- If a material requirement is ambiguous, ask the minimum necessary question before changing state.${tagsLine}`;
  }

  function normalizeStep(step, index = 0, idFactory) {
    const makeId = typeof idFactory === "function"
      ? idFactory
      : prefix => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
    const provider = PROVIDERS[step?.provider] ? step.provider : "codex";
    return {
      id: String(step?.id || makeId("step")),
      name: String(step?.name || `步骤 ${index + 1}`).slice(0, 80),
      provider,
      prompt: String(step?.prompt || "").slice(0, 50000),
      outputVariable: String(step?.outputVariable || `步骤${index + 1}输出`).slice(0, 80),
      condition: String(step?.condition || "").slice(0, 300),
      enabled: step?.enabled !== false
    };
  }

  function collectWorkflowVariableNames(workflow) {
    const names = extractVariableNames(workflow?.prompt);
    for (const step of workflow?.steps || []) {
      for (const name of extractVariableNames(step.prompt)) names.push(name);
      for (const name of extractVariableNames(step.condition)) names.push(name);
    }
    return [...new Set(names)];
  }

  function compileWorkflow(workflow) {
    if (!workflow) return [];
    return (workflow.steps || [])
      .filter(step => step.enabled !== false)
      .map((step, index) => ({
        id: step.id,
        order: index + 1,
        name: step.name,
        provider: step.provider,
        outputVariable: step.outputVariable,
        condition: fillVariables(step.condition, workflow.variables),
        prompt: adaptPrompt(step.provider, workflow, step.prompt)
      }));
  }

  function validateImportPayload(payload) {
    const errors = [];
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) errors.push("根数据必须是 JSON 对象");
    const schemaVersion = Number(payload?.schemaVersion || 1);
    if (!Number.isFinite(schemaVersion) || schemaVersion < 1) errors.push("schemaVersion 无效");
    if (schemaVersion > SCHEMA_VERSION) errors.push(`文件来自更高版本（v${schemaVersion}），当前仅支持到 v${SCHEMA_VERSION}`);

    const kind = payload?.kind || (Array.isArray(payload?.workspaces) ? "promptboost-backup" : "unknown");
    if (!["promptboost-workspace", "promptboost-template", "promptboost-share", "promptboost-backup"].includes(kind)) {
      errors.push("无法识别的 PromptBoost 文件类型");
    }
    if (kind === "promptboost-workspace" && (!payload.workspace || typeof payload.workspace !== "object")) errors.push("工作区数据缺失");
    if (["promptboost-template", "promptboost-share"].includes(kind) && (!payload.workflow || typeof payload.workflow !== "object")) errors.push("工作流数据缺失");
    if (kind === "promptboost-backup" && !Array.isArray(payload.workspaces)) errors.push("完整备份缺少工作区列表");

    const directWorkflow = payload?.workflow;
    if (directWorkflow?.steps && !Array.isArray(directWorkflow.steps)) errors.push("工作流 steps 必须是数组");
    if (Array.isArray(directWorkflow?.steps) && directWorkflow.steps.length > 100) errors.push("单个工作流步骤超过 100 个的安全限制");

    const workspaces = kind === "promptboost-workspace" ? [payload.workspace] : payload?.workspaces || [];
    if (workspaces.length > 50) errors.push("工作区数量超过 50 个的安全限制");
    let workflowCount = 0;
    for (const workspace of workspaces) {
      if (workspace?.workflows && !Array.isArray(workspace.workflows)) errors.push("工作区 workflows 必须是数组");
      workflowCount += Array.isArray(workspace?.workflows) ? workspace.workflows.length : 0;
      for (const workflow of workspace?.workflows || []) {
        if (workflow?.steps && !Array.isArray(workflow.steps)) errors.push("工作流 steps 必须是数组");
        if (Array.isArray(workflow?.steps) && workflow.steps.length > 100) errors.push("单个工作流步骤超过 100 个的安全限制");
      }
    }
    if (workflowCount > 2000) errors.push("工作流数量超过 2000 个的安全限制");

    return { ok: errors.length === 0, errors, kind, schemaVersion };
  }

  return Object.freeze({
    SCHEMA_VERSION,
    PROVIDERS,
    PROVIDER_KEYS,
    extractVariableNames,
    fillVariables,
    adaptPrompt,
    normalizeStep,
    collectWorkflowVariableNames,
    compileWorkflow,
    validateImportPayload
  });
});
