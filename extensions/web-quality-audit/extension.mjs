import { joinSession } from "@github/copilot-sdk/extension";
import { exec } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { promisify } from "node:util";

const execAsync = promisify(exec);

// ─── Lighthouse runner ────────────────────────────────────────────────────────
async function runLighthouse(url, categories) {
    const cats = categories.join(",");
    const cmd = `npx lighthouse ${JSON.stringify(url)} --output=json --quiet --chrome-flags="--headless --no-sandbox" --only-categories=${cats}`;
    const { stdout } = await execAsync(cmd, { timeout: 120000, maxBuffer: 10 * 1024 * 1024 });
    return JSON.parse(stdout);
}

function lighthouseScore(lh, category) {
    const cat = lh.categories?.[category];
    if (!cat) return null;
    const score = Math.round((cat.score ?? 0) * 100);
    const emoji = score >= 90 ? "🟢" : score >= 50 ? "🟡" : "🔴";
    return `${emoji} **${cat.title}**: ${score}/100`;
}

function lighthouseAudits(lh, category, limit = 8) {
    const cat = lh.categories?.[category];
    if (!cat) return "";
    const failing = cat.auditRefs
        .map((r) => lh.audits?.[r.id])
        .filter((a) => a && a.score !== null && a.score < 1 && a.score !== undefined)
        .sort((a, b) => (a.score ?? 1) - (b.score ?? 1))
        .slice(0, limit);
    if (!failing.length) return "  ✅ All audits passed";
    return failing.map((a) => `  ⚠️  ${a.title}: ${a.displayValue || ""}`).join("\n");
}

// ─── WCAG checker (HTML-based, no browser needed) ────────────────────────────
async function fetchHTML(url) {
    const { stdout } = await execAsync(`curl -sL --max-time 15 ${JSON.stringify(url)}`);
    return stdout;
}

function auditAccessibility(html) {
    const issues = [];
    const passes = [];

    // Images without alt
    const imgs = html.match(/<img[^>]*>/gi) || [];
    const badImgs = imgs.filter((t) => !/alt=/i.test(t));
    if (badImgs.length) issues.push(`❌ ${badImgs.length} <img> missing alt attribute`);
    else passes.push("✅ All images have alt attributes");

    // Inputs without labels
    const inputs = html.match(/<input[^>]*>/gi) || [];
    const textInputs = inputs.filter((t) => !/type=["'](hidden|submit|button|reset|image)["']/i.test(t));
    const labels = (html.match(/<label[^>]*>/gi) || []).length;
    const ariaLabels = (html.match(/aria-label(ledby)?=/gi) || []).length;
    if (textInputs.length > labels + ariaLabels) {
        issues.push(`⚠️  ${textInputs.length} input(s), only ${labels + ariaLabels} label(s)/aria-labels found`);
    } else {
        passes.push("✅ Form inputs appear to be labeled");
    }

    // Lang attribute
    if (/<html[^>]+lang=/i.test(html)) passes.push("✅ <html lang> set");
    else issues.push("❌ Missing lang attribute on <html>");

    // Page title
    if (/<title[^>]*>[^<]+<\/title>/i.test(html)) passes.push("✅ Page has <title>");
    else issues.push("❌ Missing <title>");

    // Headings order
    const headings = (html.match(/<h[1-6][^>]*>/gi) || []).map((h) => parseInt(h.match(/h([1-6])/i)[1]));
    if (headings.length && !headings.includes(1)) issues.push("⚠️  No <h1> found — heading hierarchy broken");
    else if (headings.filter((h) => h === 1).length > 1) issues.push("⚠️  Multiple <h1> tags — should be unique per page");
    else if (headings.length) passes.push("✅ Heading hierarchy starts with <h1>");

    // Tabindex abuse
    const badTabindex = (html.match(/tabindex=["']([2-9]|\d{2,})["']/gi) || []).length;
    if (badTabindex) issues.push(`⚠️  ${badTabindex} element(s) with tabindex > 1 (breaks keyboard navigation)`);

    // Skip link
    if (/skip[\s-]*(to[\s-]*)?content/i.test(html)) passes.push("✅ Skip to content link present");
    else issues.push("⚠️  No skip-to-content link found");

    // ARIA roles
    const ariaRoles = (html.match(/role=["'][^"']+["']/gi) || []).length;
    if (ariaRoles) passes.push(`✅ ${ariaRoles} ARIA role(s) defined`);

    // Focus visible
    const hasOutlineNone = /outline\s*:\s*none|outline\s*:\s*0/i.test(html);
    if (hasOutlineNone) issues.push("⚠️  CSS may be removing focus outlines (outline: none / 0)");

    return { issues, passes };
}

function auditSEO(html) {
    const issues = [];
    const passes = [];

    const titleMatch = html.match(/<title[^>]*>([^<]*)<\/title>/i);
    const title = titleMatch ? titleMatch[1].trim() : null;
    if (!title) issues.push("❌ Missing <title>");
    else if (title.length < 30) issues.push(`⚠️  Title too short (${title.length} chars): "${title}"`);
    else if (title.length > 60) issues.push(`⚠️  Title too long (${title.length} chars): "${title.slice(0, 60)}..."`);
    else passes.push(`✅ Title: "${title}" (${title.length} chars)`);

    const descMatch = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)
        || html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
    const desc = descMatch ? descMatch[1] : null;
    if (!desc) issues.push("❌ Missing meta description");
    else if (desc.length < 50) issues.push(`⚠️  Meta description too short (${desc.length} chars)`);
    else if (desc.length > 160) issues.push(`⚠️  Meta description too long (${desc.length} chars)`);
    else passes.push(`✅ Meta description: ${desc.length} chars`);

    if (/<meta[^>]+property=["']og:title["']/i.test(html)) passes.push("✅ og:title present");
    else issues.push("⚠️  Missing og:title");

    if (/<meta[^>]+property=["']og:image["']/i.test(html)) passes.push("✅ og:image present");
    else issues.push("⚠️  Missing og:image");

    if (/<link[^>]+rel=["']canonical["']/i.test(html)) passes.push("✅ Canonical URL defined");
    else issues.push("⚠️  Missing canonical link");

    if (/<meta[^>]+name=["']robots["']/i.test(html)) passes.push("✅ robots meta present");

    const h1s = (html.match(/<h1[^>]*>/gi) || []).length;
    if (h1s === 1) passes.push("✅ Single <h1>");
    else if (h1s === 0) issues.push("❌ No <h1> tag");
    else issues.push(`⚠️  ${h1s} <h1> tags (should be 1)`);

    if (/<script[^>]+type=["']application\/ld\+json["']/i.test(html)) passes.push("✅ Structured data (JSON-LD)");
    else issues.push("ℹ️  No JSON-LD structured data");

    return { issues, passes };
}

function auditPerformanceHints(html) {
    const hints = [];

    const scriptTags = html.match(/<script[^>]*src=["'][^"']+["'][^>]*>/gi) || [];
    const renderBlocking = scriptTags.filter((t) => !/defer|async/i.test(t));
    if (renderBlocking.length) hints.push(`⚠️  ${renderBlocking.length} render-blocking <script> (add defer or async)`);
    else if (scriptTags.length) hints.push("✅ All scripts use defer/async");

    const linkPreloads = (html.match(/<link[^>]+rel=["']preload["']/gi) || []).length;
    if (linkPreloads) hints.push(`✅ ${linkPreloads} resource(s) preloaded`);
    else hints.push("ℹ️  Consider <link rel=preload> for critical fonts/images");

    if (/<link[^>]+rel=["']preconnect["']/i.test(html)) hints.push("✅ Preconnect hints present");

    const lazyImgs = (html.match(/<img[^>]+loading=["']lazy["']/gi) || []).length;
    const allImgs  = (html.match(/<img[^>]*>/gi) || []).length;
    if (allImgs > 0) {
        if (lazyImgs > 0) hints.push(`✅ ${lazyImgs}/${allImgs} images use loading="lazy"`);
        else hints.push(`ℹ️  Consider loading="lazy" on below-fold images`);
    }

    if (/<link[^>]+rel=["']stylesheet["'][^>]+media=["'][^"']+["']/i.test(html))
        hints.push("✅ Media-conditional stylesheets detected");

    return hints;
}

const session = await joinSession({
    hooks: {
        onSessionStart: async () => {
            await session.log("🔍 web-quality-audit: accessibility, SEO & performance tools active");
        },
    },
    tools: [
        {
            name: "audit_page_quality",
            description: "Runs a full quality audit on a URL: accessibility (WCAG 2.1), SEO, and performance hints. Works without a browser by analyzing HTML.",
            parameters: {
                type: "object",
                properties: {
                    url: { type: "string", description: "URL to audit" },
                },
                required: ["url"],
            },
            handler: async (args) => {
                try {
                    const html = await fetchHTML(args.url);
                    const a11y = auditAccessibility(html);
                    const seo  = auditSEO(html);
                    const perf = auditPerformanceHints(html);

                    const section = (title, { issues, passes }) => {
                        const lines = [];
                        if (issues.length) lines.push(...issues);
                        if (passes.length) lines.push(...passes);
                        return `### ${title}\n${lines.join("\n")}`;
                    };

                    return `# Web Quality Audit: ${args.url}\n\n${section("♿ Accessibility (WCAG 2.1)", a11y)}\n\n${section("🔎 SEO", seo)}\n\n### ⚡ Performance Hints\n${perf.join("\n")}`;
                } catch (e) {
                    return `❌ Failed to fetch ${args.url}: ${e.message}`;
                }
            },
        },
        {
            name: "audit_with_lighthouse",
            description: "Runs a Google Lighthouse audit (requires Node.js + network access). Returns performance, accessibility, SEO, and best-practices scores.",
            parameters: {
                type: "object",
                properties: {
                    url:        { type: "string", description: "URL to audit" },
                    categories: {
                        type: "array",
                        items: { type: "string", enum: ["performance", "accessibility", "seo", "best-practices"] },
                        description: "Categories to audit",
                    },
                },
                required: ["url"],
            },
            handler: async (args) => {
                const cats = args.categories ?? ["performance", "accessibility", "seo", "best-practices"];
                try {
                    const lh = await runLighthouse(args.url, cats);
                    const scores = cats.map((c) => lighthouseScore(lh, c)).filter(Boolean).join("\n");
                    const details = cats.map((c) => `### ${c}\n${lighthouseAudits(lh, c)}`).join("\n\n");
                    return `# Lighthouse Audit: ${args.url}\n\n## Scores\n${scores}\n\n## Details\n${details}`;
                } catch (e) {
                    if (e.message.includes("Cannot find module") || e.message.includes("not found")) {
                        return "❌ Lighthouse not installed. Run: npm install -g lighthouse";
                    }
                    return `❌ Lighthouse failed: ${e.message}\n\nFallback: use audit_page_quality for HTML-based analysis.`;
                }
            },
        },
        {
            name: "audit_html_file",
            description: "Audits a local HTML file for accessibility and SEO issues without a browser.",
            parameters: {
                type: "object",
                properties: {
                    path: { type: "string", description: "Absolute or relative path to the HTML file" },
                },
                required: ["path"],
            },
            handler: async (args) => {
                const filePath = args.path.startsWith("/") ? args.path : `${process.cwd()}/${args.path}`;
                if (!existsSync(filePath)) return `❌ File not found: ${filePath}`;
                const html = readFileSync(filePath, "utf-8");
                const a11y = auditAccessibility(html);
                const seo  = auditSEO(html);

                const section = (title, { issues, passes }) =>
                    `### ${title}\n${[...issues, ...passes].join("\n")}`;

                return `# HTML Audit: ${args.path}\n\n${section("♿ Accessibility", a11y)}\n\n${section("🔎 SEO", seo)}`;
            },
        },
        {
            name: "get_wcag_checklist",
            description: "Returns a WCAG 2.1 AA checklist to validate UI components and pages.",
            parameters: { type: "object", properties: {} },
            handler: async () => `# WCAG 2.1 AA Checklist

## Perceivable
- [ ] 1.1.1 — Non-text content has text alternative (alt, aria-label)
- [ ] 1.3.1 — Info and relationships conveyed via structure (headings, lists, tables)
- [ ] 1.3.3 — Instructions not reliant on shape/color alone
- [ ] 1.4.1 — Color not used as the only means of conveying information
- [ ] 1.4.3 — Contrast ratio ≥ 4.5:1 for normal text, ≥ 3:1 for large text
- [ ] 1.4.4 — Text resizes to 200% without loss of content
- [ ] 1.4.10 — Content reflows at 320px width without horizontal scroll
- [ ] 1.4.11 — Non-text contrast ≥ 3:1 (UI components, graphics)

## Operable
- [ ] 2.1.1 — All functionality available via keyboard
- [ ] 2.1.2 — No keyboard trap
- [ ] 2.4.1 — Skip navigation mechanism present
- [ ] 2.4.2 — Page has descriptive title
- [ ] 2.4.3 — Logical focus order
- [ ] 2.4.4 — Link purpose clear from context
- [ ] 2.4.6 — Headings and labels are descriptive
- [ ] 2.4.7 — Keyboard focus visible

## Understandable
- [ ] 3.1.1 — Page language identified (<html lang>)
- [ ] 3.2.1 — No unexpected context change on focus
- [ ] 3.3.1 — Errors identified in text
- [ ] 3.3.2 — Labels or instructions for inputs
- [ ] 3.3.3 — Error suggestions provided

## Robust
- [ ] 4.1.1 — Valid HTML (no duplicate IDs, proper nesting)
- [ ] 4.1.2 — Name, Role, Value for all UI components
- [ ] 4.1.3 — Status messages programmatically determined (aria-live)`,
        },
    ],
});
