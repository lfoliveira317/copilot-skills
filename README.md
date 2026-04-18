# Copilot CLI Skills

A collection of **5 production-quality GitHub Copilot CLI extensions** that bring frontend design intelligence, Manus-style task persistence, UI/UX patterns, browser automation, and web quality auditing into your sessions.

---

## Extensions

| Extension | Description | Key Tools |
|-----------|-------------|-----------|
| **frontend-design** | Anti-AI-slop design rules. Injects design principles on every UI prompt. | `design_principles`, `get_color_palette`, `get_typography_stack`, `get_animation_tokens` |
| **planning-with-files** | Manus-style task persistence via `task_plan.md`, `findings.md`, `deliverable.md` | `create_task_plan`, `update_task_plan`, `add_finding`, `update_deliverable`, `read_plan_files` |
| **ui-ux-designer** | Production-ready UI component patterns, spacing scale, UX principles | `get_ui_pattern`, `get_spacing_scale`, `get_ux_principles`, `get_layout_system` |
| **browser-use** | Headless browser via Playwright/Chrome: screenshots, page analysis, scripting | `browser_screenshot`, `browser_analyze_page`, `browser_run_script`, `browser_check_links` |
| **web-quality-audit** | WCAG 2.1, SEO, and performance auditing — works without a browser | `audit_page_quality`, `audit_with_lighthouse`, `audit_html_file`, `get_wcag_checklist` |

---

## Quick Install

```bash
git clone https://github.com/YOUR_USERNAME/copilot-skills.git
cd copilot-skills
chmod +x install.sh
./install.sh
```

Then restart Copilot CLI or run `/clear` to activate.

---

## Selective Install

```bash
# Install only specific extensions
./install.sh frontend-design planning-with-files

# List installed extensions
./install.sh --list

# Update (re-run install)
./install.sh

# Uninstall all
./install.sh --uninstall

# Uninstall specific
./install.sh frontend-design --uninstall
```

---

## Extension Details

### 🎨 frontend-design

Automatically injects design principles whenever you ask about UI/CSS/components. Prevents the most common AI-generated UI anti-patterns.

**Auto-triggers on keywords:** `ui`, `design`, `css`, `component`, `tailwind`, `landing`, `hero`, `animation`, `theme`, etc.

**Design rules enforced:**
- ❌ No generic purple gradients, glassmorphism without purpose, raw Tailwind defaults
- ✅ Bold color palettes using `oklch()`, intentional typography with weight hierarchy
- ✅ Animations with meaning (entrance/exit/state), micro-interactions
- ✅ WCAG AA contrast minimums, `prefers-reduced-motion` support

**Available palettes:** `neutral`, `vibrant`, `earth`, `neon`, `monochrome`  
**Typography moods:** `editorial`, `technical`, `luxury`, `brutalist`, `minimal`

---

### 📋 planning-with-files

Implements the Manus workflow: persistent task context stored on disk so complex builds don't lose track of goals across sessions.

**Files created in CWD:**
- `task_plan.md` — Goal, ordered steps with checkboxes, constraints
- `findings.md` — Timestamped research findings and discoveries  
- `deliverable.md` — Current output status and artifact list

**Session hook:** Automatically loads existing plan files into context on session start.

---

### 🖌️ ui-ux-designer

50+ component patterns and a comprehensive UX principles library. Covers information architecture, visual hierarchy, feedback states, accessibility, and responsive design.

**Component patterns:** `button`, `card`, `input`, `modal`, `navbar`, `toast`  
**Layout systems:** Grid and flex utility classes  
**Spacing:** 4px base grid with semantic tokens

---

### 🌐 browser-use

Interacts with live websites using headless Chrome or Playwright.

**Requirements:** Chromium/Chrome installed, or `npx playwright install chromium` for full scripting support.

```
browser_screenshot   → saves screenshot.png
browser_analyze_page → HTML-based metadata + SEO check
browser_run_script   → evaluate JS on live page (Playwright)
browser_check_links  → crawl and check internal links
```

---

### 🔍 web-quality-audit

Audits web pages for quality without requiring a browser — works by analyzing raw HTML.

```
audit_page_quality    → A11y + SEO + performance hints (HTML-based)
audit_with_lighthouse → Full Lighthouse scores (requires Node.js)
audit_html_file       → Audit a local .html file
get_wcag_checklist    → WCAG 2.1 AA interactive checklist
```

---

## Requirements

- **GitHub Copilot CLI** installed and authenticated
- **Node.js** (for browser-use scripting and Lighthouse)
- **Chromium/Chrome** (for browser-use screenshots)
- Optional: `npx playwright install chromium` for full browser scripting

---

## Updating

```bash
cd copilot-skills
git pull
./install.sh   # re-copies updated files
```

---

## Project Structure

```
copilot-skills/
├── install.sh
├── README.md
└── extensions/
    ├── frontend-design/
    │   └── extension.mjs
    ├── planning-with-files/
    │   └── extension.mjs
    ├── ui-ux-designer/
    │   └── extension.mjs
    ├── browser-use/
    │   └── extension.mjs
    └── web-quality-audit/
        └── extension.mjs
```

---

## License

MIT
