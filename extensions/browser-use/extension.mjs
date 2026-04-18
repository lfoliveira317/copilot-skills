import { joinSession } from "@github/copilot-sdk/extension";
import { execFile, exec } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";

const execAsync = promisify(exec);
const execFileAsync = promisify(execFile);

// ─── Browser detection ────────────────────────────────────────────────────────
async function detectBrowser() {
    const candidates =
        process.platform === "win32"
            ? ["C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
               "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"]
            : process.platform === "darwin"
            ? ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
               "/Applications/Chromium.app/Contents/MacOS/Chromium"]
            : ["/usr/bin/chromium-browser", "/usr/bin/chromium",
               "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable"];

    for (const c of candidates) {
        if (existsSync(c)) return c;
    }

    // Try which/where
    const which = process.platform === "win32" ? "where" : "which";
    for (const name of ["chromium-browser", "chromium", "google-chrome", "google-chrome-stable"]) {
        try {
            const { stdout } = await execAsync(`${which} ${name}`);
            const path = stdout.trim().split("\n")[0];
            if (path) return path;
        } catch {}
    }
    return null;
}

async function checkPlaywright() {
    try {
        await execAsync("npx playwright --version");
        return true;
    } catch {
        return false;
    }
}

// ─── Screenshot via headless Chrome ──────────────────────────────────────────
async function chromeScreenshot(url, outputPath, browser) {
    const args = [
        "--headless=new",
        "--no-sandbox", "--disable-setuid-sandbox",
        "--disable-gpu", "--disable-dev-shm-usage",
        `--screenshot=${outputPath}`,
        "--window-size=1440,900",
        url,
    ];
    await execFileAsync(browser, args, { timeout: 30000 });
}

// ─── Playwright screenshot ────────────────────────────────────────────────────
async function playwrightScreenshot(url, outputPath) {
    const script = `
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.goto(${JSON.stringify(url)}, { waitUntil: 'networkidle', timeout: 30000 });
  await p.screenshot({ path: ${JSON.stringify(outputPath)}, fullPage: false });
  await b.close();
})();`;
    await execAsync(`node -e ${JSON.stringify(script)}`, { timeout: 45000 });
}

// ─── HTML fetch & analysis ────────────────────────────────────────────────────
async function fetchHTML(url) {
    const { stdout } = await execAsync(`curl -sL --max-time 15 ${JSON.stringify(url)}`);
    return stdout;
}

function analyzeHTML(html, url) {
    const results = [];

    // Title
    const titleMatch = html.match(/<title[^>]*>([^<]*)<\/title>/i);
    results.push(`**Title:** ${titleMatch ? titleMatch[1].trim() : "❌ Missing"}`);

    // Meta description
    const descMatch = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)
        || html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
    const desc = descMatch ? descMatch[1] : null;
    results.push(`**Meta description:** ${desc ? `✅ "${desc.slice(0, 80)}"` : "❌ Missing"}`);

    // OG tags
    const hasOG = /<meta[^>]+property=["']og:/i.test(html);
    results.push(`**Open Graph tags:** ${hasOG ? "✅ Present" : "⚠️  Missing"}`);

    // Viewport
    const hasViewport = /<meta[^>]+name=["']viewport["']/i.test(html);
    results.push(`**Viewport meta:** ${hasViewport ? "✅ Present" : "❌ Missing"}`);

    // Lang attribute
    const langMatch = html.match(/<html[^>]+lang=["']([^"']*)["']/i);
    results.push(`**Lang attribute:** ${langMatch ? `✅ lang="${langMatch[1]}"` : "⚠️  Missing"}`);

    // H1
    const h1s = (html.match(/<h1[^>]*>/gi) || []).length;
    results.push(`**H1 tags:** ${h1s === 1 ? "✅ 1 (correct)" : h1s === 0 ? "❌ None" : `⚠️  ${h1s} (should be 1)`}`);

    // Images without alt
    const imgTags = html.match(/<img[^>]*>/gi) || [];
    const imgsNoAlt = imgTags.filter((t) => !/alt=["'][^"']+["']/i.test(t)).length;
    results.push(`**Images missing alt:** ${imgsNoAlt === 0 ? "✅ None" : `❌ ${imgsNoAlt} image(s)`}`);

    // Canonical
    const hasCanonical = /<link[^>]+rel=["']canonical["']/i.test(html);
    results.push(`**Canonical link:** ${hasCanonical ? "✅ Present" : "⚠️  Missing"}`);

    // Skip to content
    const hasSkipLink = /skip[\s-]*(to[\s-]*)?content/i.test(html);
    results.push(`**Skip to content link:** ${hasSkipLink ? "✅ Present" : "⚠️  Consider adding"}`);

    return results.join("\n");
}

const session = await joinSession({
    hooks: {
        onSessionStart: async () => {
            await session.log("🌐 browser-use: web browser tools active");
        },
    },
    tools: [
        {
            name: "browser_screenshot",
            description: "Takes a screenshot of a URL using headless Chrome or Playwright and saves it to a file.",
            parameters: {
                type: "object",
                properties: {
                    url:    { type: "string", description: "URL to screenshot" },
                    output: { type: "string", description: "Output file path (default: ./screenshot.png)" },
                },
                required: ["url"],
            },
            handler: async (args) => {
                const outputPath = args.output ?? join(process.cwd(), "screenshot.png");
                const dir = join(outputPath, "..");
                if (!existsSync(dir)) mkdirSync(dir, { recursive: true });

                // Try playwright first (more reliable)
                const hasPW = await checkPlaywright();
                if (hasPW) {
                    try {
                        await playwrightScreenshot(args.url, outputPath);
                        return `✅ Screenshot saved to ${outputPath} (via Playwright)`;
                    } catch (e) {
                        await session.log(`Playwright failed: ${e.message}`, { level: "warning" });
                    }
                }

                // Fall back to headless Chrome
                const browser = await detectBrowser();
                if (!browser) {
                    return "❌ No browser found. Install Chromium or run: npx playwright install chromium";
                }
                try {
                    await chromeScreenshot(args.url, outputPath, browser);
                    return `✅ Screenshot saved to ${outputPath} (via ${browser})`;
                } catch (e) {
                    return `❌ Screenshot failed: ${e.message}`;
                }
            },
        },
        {
            name: "browser_analyze_page",
            description: "Fetches a URL and analyzes its HTML for SEO, accessibility, and metadata completeness.",
            parameters: {
                type: "object",
                properties: {
                    url: { type: "string", description: "URL to analyze" },
                },
                required: ["url"],
            },
            handler: async (args) => {
                try {
                    const html = await fetchHTML(args.url);
                    const analysis = analyzeHTML(html, args.url);
                    return `## Page Analysis: ${args.url}\n\n${analysis}`;
                } catch (e) {
                    return `❌ Failed to fetch ${args.url}: ${e.message}`;
                }
            },
        },
        {
            name: "browser_run_script",
            description: "Runs a JavaScript snippet on a URL using Playwright and returns the result. Use for scraping, validation, or testing interactions.",
            parameters: {
                type: "object",
                properties: {
                    url:    { type: "string", description: "URL to open" },
                    script: { type: "string", description: "JavaScript to evaluate in page context. Must return a JSON-serializable value." },
                },
                required: ["url", "script"],
            },
            handler: async (args) => {
                const hasPW = await checkPlaywright();
                if (!hasPW) return "❌ Playwright not installed. Run: npx playwright install chromium";

                const nodeScript = `
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto(${JSON.stringify(args.url)}, { waitUntil: 'domcontentloaded', timeout: 30000 });
  const result = await p.evaluate(() => { ${args.script} });
  console.log(JSON.stringify(result));
  await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });`;

                try {
                    const { stdout, stderr } = await execAsync(`node -e ${JSON.stringify(nodeScript)}`, { timeout: 45000 });
                    if (stderr) return `⚠️  ${stderr.trim()}\n\nResult: ${stdout.trim()}`;
                    return `✅ Result:\n${stdout.trim()}`;
                } catch (e) {
                    return `❌ Script failed: ${e.message}`;
                }
            },
        },
        {
            name: "browser_check_links",
            description: "Fetches a URL and checks all internal links for broken references (HTTP status).",
            parameters: {
                type: "object",
                properties: {
                    url:   { type: "string", description: "Base URL to check" },
                    limit: { type: "number", description: "Max links to check (default: 20)" },
                },
                required: ["url"],
            },
            handler: async (args) => {
                const limit = args.limit ?? 20;
                try {
                    const html = await fetchHTML(args.url);
                    const base = new URL(args.url);
                    const hrefs = [...new Set(
                        (html.match(/href=["']([^"'#?][^"']*?)["']/gi) || [])
                            .map((m) => m.match(/href=["']([^"']+)["']/i)?.[1])
                            .filter(Boolean)
                            .map((h) => {
                                try {
                                    const u = new URL(h, base);
                                    return u.hostname === base.hostname ? u.href : null;
                                } catch { return null; }
                            })
                            .filter(Boolean)
                    )].slice(0, limit);

                    const results = [];
                    for (const href of hrefs) {
                        try {
                            const { stdout } = await execAsync(`curl -sI --max-time 8 -o /dev/null -w "%{http_code}" ${JSON.stringify(href)}`);
                            const code = stdout.trim();
                            const ok = code.startsWith("2") || code.startsWith("3");
                            results.push(`${ok ? "✅" : "❌"} ${code} — ${href}`);
                        } catch {
                            results.push(`❌ timeout — ${href}`);
                        }
                    }
                    return `## Link Check: ${args.url}\nChecked ${results.length} links:\n\n${results.join("\n")}`;
                } catch (e) {
                    return `❌ Failed: ${e.message}`;
                }
            },
        },
    ],
});
