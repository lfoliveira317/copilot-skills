import { joinSession } from "@github/copilot-sdk/extension";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getPlanDir(cwd) {
    return cwd ?? process.cwd();
}

function readFile(path) {
    return existsSync(path) ? readFileSync(path, "utf-8") : null;
}

function writeFile(path, content) {
    const dir = join(path, "..");
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    writeFileSync(path, content, "utf-8");
}

function appendFile(path, content) {
    const existing = readFile(path) ?? "";
    writeFile(path, existing + content);
}

function loadPlanContext(cwd) {
    const dir = getPlanDir(cwd);
    const plan     = readFile(join(dir, "task_plan.md"));
    const findings = readFile(join(dir, "findings.md"));
    const deliver  = readFile(join(dir, "deliverable.md"));

    const parts = [];
    if (plan)     parts.push(`## Current Task Plan\n${plan}`);
    if (findings) parts.push(`## Findings\n${findings}`);
    if (deliver)  parts.push(`## Deliverable Status\n${deliver}`);
    return parts.length ? `\n---\n### 📋 Persistent Planning Context\n${parts.join("\n\n")}` : null;
}

const PLANNING_RE = /\b(plan|task|goal|objective|build|create|develop|implement|deliverable|progress|status|findings?|research|architecture|requirements?|sprint|milestone)\b/i;

const session = await joinSession({
    hooks: {
        onSessionStart: async (input) => {
            const ctx = loadPlanContext(input.cwd);
            if (ctx) {
                await session.log("📋 planning-with-files: loaded task_plan.md / findings.md / deliverable.md");
                return { additionalContext: ctx };
            }
            await session.log("📋 planning-with-files: no plan files found — use create_task_plan to start");
        },
        onUserPromptSubmitted: async (input) => {
            if (PLANNING_RE.test(input.prompt)) {
                const ctx = loadPlanContext(input.cwd);
                if (ctx) return { additionalContext: ctx };
            }
        },
    },
    tools: [
        {
            name: "create_task_plan",
            description: "Creates or overwrites task_plan.md in the current working directory. Use this at the start of any complex task to record goal, steps, and context.",
            parameters: {
                type: "object",
                properties: {
                    title:       { type: "string", description: "Task title" },
                    goal:        { type: "string", description: "What we are trying to accomplish" },
                    steps:       { type: "array",  items: { type: "string" }, description: "List of planned steps" },
                    constraints: { type: "string", description: "Tech stack, limitations, requirements" },
                    notes:       { type: "string", description: "Any other relevant context" },
                },
                required: ["title", "goal", "steps"],
            },
            handler: async (args, inv) => {
                const cwd  = process.cwd();
                const path = join(cwd, "task_plan.md");
                const ts   = new Date().toISOString();
                const stepList = args.steps.map((s, i) => `- [ ] ${i + 1}. ${s}`).join("\n");
                const content = `# Task Plan: ${args.title}
> Created: ${ts}

## Goal
${args.goal}

## Steps
${stepList}

${args.constraints ? `## Constraints\n${args.constraints}\n` : ""}
${args.notes ? `## Notes\n${args.notes}\n` : ""}`;
                writeFile(path, content);
                return `✅ task_plan.md created at ${path}`;
            },
        },
        {
            name: "update_task_plan",
            description: "Updates a specific step in task_plan.md, marking it as done or updating its text.",
            parameters: {
                type: "object",
                properties: {
                    step_number: { type: "number", description: "1-based step number to update" },
                    done:        { type: "boolean", description: "Mark step as completed" },
                    note:        { type: "string",  description: "Optional note to append to the step" },
                },
                required: ["step_number"],
            },
            handler: async (args) => {
                const path = join(process.cwd(), "task_plan.md");
                let content = readFile(path);
                if (!content) return "❌ task_plan.md not found. Run create_task_plan first.";

                const lines = content.split("\n");
                let count = 0;
                const updated = lines.map((line) => {
                    const m = line.match(/^- \[[ x]\] (\d+)\. (.+)/);
                    if (m && Number(m[1]) === args.step_number) {
                        count++;
                        const check = args.done ? "x" : " ";
                        const note  = args.note ? ` _(${args.note})_` : "";
                        return `- [${check}] ${m[1]}. ${m[2]}${note}`;
                    }
                    return line;
                });
                if (!count) return `❌ Step ${args.step_number} not found in task_plan.md`;
                writeFile(path, updated.join("\n"));
                return `✅ Step ${args.step_number} updated in task_plan.md`;
            },
        },
        {
            name: "add_finding",
            description: "Appends a research finding or discovery to findings.md.",
            parameters: {
                type: "object",
                properties: {
                    category: { type: "string", description: "Category (e.g. 'API', 'Architecture', 'Bug', 'Research')" },
                    finding:  { type: "string", description: "The finding to record" },
                },
                required: ["category", "finding"],
            },
            handler: async (args) => {
                const path = join(process.cwd(), "findings.md");
                const ts   = new Date().toISOString().slice(0, 16).replace("T", " ");
                const entry = `\n## [${ts}] ${args.category}\n${args.finding}\n`;
                const existing = readFile(path);
                if (!existing) {
                    writeFile(path, `# Findings\n${entry}`);
                } else {
                    appendFile(path, entry);
                }
                return `✅ Finding added to findings.md`;
            },
        },
        {
            name: "update_deliverable",
            description: "Creates or updates deliverable.md with the current output, artifacts, or completion status.",
            parameters: {
                type: "object",
                properties: {
                    status:    { type: "string", enum: ["in-progress", "complete", "blocked"], description: "Current status" },
                    summary:   { type: "string", description: "Summary of what was built/delivered" },
                    artifacts: { type: "array", items: { type: "string" }, description: "List of file paths or URLs created" },
                    blockers:  { type: "string", description: "If blocked, describe the blocker" },
                },
                required: ["status", "summary"],
            },
            handler: async (args) => {
                const path = join(process.cwd(), "deliverable.md");
                const ts   = new Date().toISOString();
                const artifacts = args.artifacts?.length
                    ? `\n## Artifacts\n${args.artifacts.map((a) => `- ${a}`).join("\n")}`
                    : "";
                const blockers = args.blockers ? `\n## Blockers\n${args.blockers}` : "";
                const content = `# Deliverable
> Last updated: ${ts}

## Status: ${args.status.toUpperCase()}

## Summary
${args.summary}
${artifacts}${blockers}
`;
                writeFile(path, content);
                return `✅ deliverable.md updated (status: ${args.status})`;
            },
        },
        {
            name: "read_plan_files",
            description: "Reads and returns the current contents of task_plan.md, findings.md, and deliverable.md.",
            parameters: { type: "object", properties: {} },
            handler: async () => {
                const cwd  = process.cwd();
                const ctx  = loadPlanContext(cwd);
                return ctx ?? "No plan files found. Run create_task_plan to start.";
            },
        },
    ],
});
