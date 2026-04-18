import { joinSession } from "@github/copilot-sdk/extension";

// ─── Design context injected on every frontend/UI prompt ─────────────────────
const DESIGN_CONTEXT = `
## 🎨 Frontend Design Rules (Anti-AI-Slop)

### ❌ NEVER DO:
- Purple/violet gradients as a primary aesthetic
- Generic hero with "Transform Your Business" copy
- Glassmorphism without purpose
- Raw Tailwind defaults (blue-500, gray-200) without a design system
- Decorative animations that communicate nothing
- Card grids that look like every SaaS template
- Light gray backgrounds (#f5f5f5) as the only surface distinction

### ✅ ALWAYS DO:
- **Bold, opinionated color palette** — define oklch() tokens, not one-offs
- **Intentional typography** — display font + body font pairing with weight hierarchy (300/700/900)
- **Motion with meaning** — animations communicate state (entrance, exit, loading, success, error)
- **Micro-interactions** — hover states, focus rings, active states feel crafted
- **Whitespace** — generous padding/margin as a design element, not an afterthought
- **Contrast hierarchy** — primary action must have highest visual weight

### Typography:
- Headings: letter-spacing -0.02em to -0.05em, line-height 1.05–1.2
- Body: line-height 1.5–1.7, font-weight 400
- Caps/labels: letter-spacing 0.08–0.15em, font-weight 500–600

### Animation Tokens:
- micro: 120ms ease-out-expo | fast: 200ms | normal: 300ms | slow: 500ms
- Always add @media (prefers-reduced-motion: reduce) fallback

### Color System:
- Use oklch() for perceptually uniform manipulation
- Minimum 4.5:1 contrast ratio for body text (WCAG AA)
- Define: --color-primary, --color-accent, --color-surface, --color-border, --color-text, --color-text-muted
- Dark mode = designed, not inverted
`.trim();

const FRONTEND_RE = /\b(ui|ux|design|component|style|css|tailwind|layout|frontend|landing|page|hero|navbar|nav|button|card|modal|sidebar|dashboard|animation|theme|color|palette|typography|font|gradient|figma|responsive|interface|website|web app|react|vue|svelte|next\.?js)\b/i;

// ─── Color palettes ───────────────────────────────────────────────────────────
const COLOR_PALETTES = {
    neutral: `:root {
  --color-primary:       oklch(18% 0.01 260);
  --color-primary-hover: oklch(28% 0.01 260);
  --color-accent:        oklch(55% 0.20 230);
  --color-accent-hover:  oklch(48% 0.20 230);
  --color-surface:       oklch(98% 0.005 260);
  --color-surface-2:     oklch(94% 0.008 260);
  --color-border:        oklch(88% 0.010 260);
  --color-text:          oklch(14% 0.010 260);
  --color-text-muted:    oklch(50% 0.010 260);
}
[data-theme="dark"] {
  --color-primary:       oklch(91% 0.01 260);
  --color-accent:        oklch(66% 0.20 230);
  --color-surface:       oklch(12% 0.01 260);
  --color-surface-2:     oklch(18% 0.01 260);
  --color-border:        oklch(28% 0.01 260);
  --color-text:          oklch(93% 0.005 260);
  --color-text-muted:    oklch(60% 0.01 260);
}`,
    vibrant: `:root {
  --color-primary:       oklch(44% 0.28 280);
  --color-primary-hover: oklch(37% 0.28 280);
  --color-accent:        oklch(72% 0.24 55);
  --color-accent-hover:  oklch(65% 0.24 55);
  --color-surface:       oklch(97% 0.012 280);
  --color-surface-2:     oklch(92% 0.018 280);
  --color-border:        oklch(84% 0.030 280);
  --color-text:          oklch(12% 0.020 280);
  --color-text-muted:    oklch(48% 0.050 280);
}
[data-theme="dark"] {
  --color-primary:       oklch(76% 0.26 280);
  --color-accent:        oklch(78% 0.24 55);
  --color-surface:       oklch(13% 0.020 280);
  --color-surface-2:     oklch(20% 0.020 280);
  --color-border:        oklch(30% 0.030 280);
  --color-text:          oklch(93% 0.010 280);
  --color-text-muted:    oklch(62% 0.050 280);
}`,
    earth: `:root {
  --color-primary:       oklch(34% 0.08 55);
  --color-primary-hover: oklch(26% 0.08 55);
  --color-accent:        oklch(62% 0.14 145);
  --color-accent-hover:  oklch(55% 0.14 145);
  --color-surface:       oklch(96% 0.020 75);
  --color-surface-2:     oklch(91% 0.025 75);
  --color-border:        oklch(82% 0.040 75);
  --color-text:          oklch(18% 0.040 55);
  --color-text-muted:    oklch(48% 0.060 55);
}
[data-theme="dark"] {
  --color-primary:       oklch(79% 0.08 55);
  --color-accent:        oklch(68% 0.14 145);
  --color-surface:       oklch(14% 0.030 55);
  --color-surface-2:     oklch(20% 0.030 55);
  --color-border:        oklch(30% 0.040 55);
  --color-text:          oklch(91% 0.020 55);
  --color-text-muted:    oklch(58% 0.040 55);
}`,
    neon: `:root {
  --color-primary:       oklch(8% 0.012 270);
  --color-primary-hover: oklch(15% 0.012 270);
  --color-accent:        oklch(82% 0.36 145);
  --color-accent-hover:  oklch(75% 0.36 145);
  --color-surface:       oklch(6% 0.018 270);
  --color-surface-2:     oklch(11% 0.018 270);
  --color-border:        oklch(22% 0.04 270);
  --color-text:          oklch(92% 0.020 270);
  --color-text-muted:    oklch(58% 0.040 270);
  --color-glow:          oklch(82% 0.36 145 / 0.4);
}`,
    monochrome: `:root {
  --color-primary:       oklch(10% 0 0);
  --color-primary-hover: oklch(22% 0 0);
  --color-accent:        oklch(10% 0 0);
  --color-surface:       oklch(97% 0 0);
  --color-surface-2:     oklch(92% 0 0);
  --color-border:        oklch(84% 0 0);
  --color-text:          oklch(8% 0 0);
  --color-text-muted:    oklch(44% 0 0);
}
[data-theme="dark"] {
  --color-primary:       oklch(93% 0 0);
  --color-surface:       oklch(9% 0 0);
  --color-surface-2:     oklch(16% 0 0);
  --color-border:        oklch(28% 0 0);
  --color-text:          oklch(95% 0 0);
  --color-text-muted:    oklch(56% 0 0);
}`,
};

// ─── Typography stacks ────────────────────────────────────────────────────────
const TYPOGRAPHY_STACKS = {
    editorial: {
        import: `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;0,900;1,400&family=Source+Serif+4:ital,opsz,wght@0,8..60,300;0,8..60,400;1,8..60,300&display=swap" rel="stylesheet">`,
        css: `:root {
  --font-display: 'Playfair Display', Georgia, serif;
  --font-body:    'Source Serif 4', Georgia, serif;
  --font-mono:    'JetBrains Mono', monospace;
  --text-sm:   clamp(0.80rem, 0.76rem + 0.20vw, 0.875rem);
  --text-base: clamp(1.00rem, 0.95rem + 0.25vw, 1.125rem);
  --text-lg:   clamp(1.25rem, 1.10rem + 0.75vw, 1.75rem);
  --text-xl:   clamp(1.75rem, 1.30rem + 2.25vw, 3.00rem);
  --text-2xl:  clamp(2.50rem, 1.80rem + 3.50vw, 5.00rem);
  --leading-display: 1.08; --leading-body: 1.68;
  --tracking-display: -0.035em; --tracking-caps: 0.12em;
}`,
    },
    technical: {
        import: `<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;900&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">`,
        css: `:root {
  --font-display: 'Inter', system-ui, sans-serif;
  --font-body:    'Inter', system-ui, sans-serif;
  --font-mono:    'JetBrains Mono', monospace;
  --text-sm:   0.875rem; --text-base: 1rem;
  --text-lg:   1.25rem;  --text-xl:   1.75rem;
  --text-2xl:  2.5rem;   --text-3xl:  4rem;
  --leading-display: 1.15; --leading-body: 1.55;
  --tracking-display: -0.030em; --tracking-caps: 0.08em;
}`,
    },
    luxury: {
        import: `<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,300;1,400&family=Jost:wght@200;300;400;500&display=swap" rel="stylesheet">`,
        css: `:root {
  --font-display: 'Cormorant Garamond', 'Didot', serif;
  --font-body:    'Jost', 'Gill Sans', sans-serif;
  --font-mono:    'JetBrains Mono', monospace;
  --text-sm:   0.80rem; --text-base: 0.95rem;
  --text-lg:   1.15rem;
  --text-xl:   clamp(1.8rem, 1.4rem + 2.0vw, 3.0rem);
  --text-2xl:  clamp(3.0rem, 2.0rem + 5.0vw, 8.0rem);
  --leading-display: 1.04; --leading-body: 1.62;
  --tracking-display: -0.040em; --tracking-caps: 0.20em;
}`,
    },
    brutalist: {
        import: `<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;700&family=Space+Mono:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet">`,
        css: `:root {
  --font-display: 'Space Grotesk', 'Arial Black', sans-serif;
  --font-body:    'Space Mono', monospace;
  --font-mono:    'Space Mono', monospace;
  --text-sm:   0.875rem; --text-base: 1rem;
  --text-xl:   clamp(2.0rem, 1.2rem + 4.0vw, 6.0rem);
  --text-2xl:  clamp(4.0rem, 2.0rem + 10vw, 16rem);
  --leading-display: 0.95; --leading-body: 1.45;
  --tracking-display: -0.050em; --tracking-caps: 0.08em;
}`,
    },
    minimal: {
        import: `<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,700;1,9..40,300&display=swap" rel="stylesheet">`,
        css: `:root {
  --font-display: 'DM Sans', 'Helvetica Neue', sans-serif;
  --font-body:    'DM Sans', 'Helvetica Neue', sans-serif;
  --font-mono:    'SF Mono', 'Fira Code', monospace;
  --text-sm:   0.875rem; --text-base: 1rem;
  --text-lg:   1.25rem;  --text-xl:   2.0rem;
  --text-2xl:  clamp(2.5rem, 1.5rem + 5.0vw, 5.5rem);
  --leading-display: 1.10; --leading-body: 1.55;
  --tracking-display: -0.040em; --tracking-caps: 0.10em;
}`,
    },
};

const session = await joinSession({
    hooks: {
        onSessionStart: async () => {
            await session.log("🎨 frontend-design: anti-AI-slop rules active");
        },
        onUserPromptSubmitted: async (input) => {
            if (FRONTEND_RE.test(input.prompt)) {
                return { additionalContext: DESIGN_CONTEXT };
            }
        },
    },
    tools: [
        {
            name: "design_principles",
            description: "Returns the full frontend design philosophy and anti-AI-slop rules. Call this before generating any UI/CSS/component code.",
            parameters: { type: "object", properties: {} },
            handler: async () => DESIGN_CONTEXT,
        },
        {
            name: "get_color_palette",
            description: "Returns a production-ready CSS color system using oklch() with light/dark mode tokens.",
            parameters: {
                type: "object",
                properties: {
                    style: {
                        type: "string",
                        enum: ["neutral", "vibrant", "earth", "neon", "monochrome"],
                        description: "Color style to generate",
                    },
                },
                required: ["style"],
            },
            handler: async (args) =>
                COLOR_PALETTES[args.style] ?? `Unknown style. Available: ${Object.keys(COLOR_PALETTES).join(", ")}`,
        },
        {
            name: "get_typography_stack",
            description: "Returns a curated Google Fonts import + CSS custom properties for typography.",
            parameters: {
                type: "object",
                properties: {
                    mood: {
                        type: "string",
                        enum: ["editorial", "technical", "luxury", "brutalist", "minimal"],
                        description: "Typographic mood",
                    },
                },
                required: ["mood"],
            },
            handler: async (args) => {
                const s = TYPOGRAPHY_STACKS[args.mood];
                if (!s) return `Unknown mood. Available: ${Object.keys(TYPOGRAPHY_STACKS).join(", ")}`;
                return `<!-- Font import -->\n${s.import}\n\n/* Typography tokens */\n${s.css}`;
            },
        },
        {
            name: "get_animation_tokens",
            description: "Returns a CSS animation token system with purposeful motion design and prefers-reduced-motion support.",
            parameters: { type: "object", properties: {} },
            handler: async () => `:root {
  /* Duration scale */
  --dur-instant: 50ms;   --dur-micro: 120ms;
  --dur-fast:   200ms;   --dur-normal: 300ms;
  --dur-slow:   500ms;   --dur-lazy:   800ms;

  /* Easing */
  --ease-out:       cubic-bezier(0.16, 1, 0.3, 1);
  --ease-in:        cubic-bezier(0.7, 0, 0.84, 0);
  --ease-in-out:    cubic-bezier(0.87, 0, 0.13, 1);
  --ease-spring:    cubic-bezier(0.34, 1.56, 0.64, 1);
  --ease-smooth:    cubic-bezier(0.45, 0.05, 0.55, 0.95);

  /* Standard transitions */
  --t-micro:  var(--dur-micro)  var(--ease-out);
  --t-fast:   var(--dur-fast)   var(--ease-out);
  --t-normal: var(--dur-normal) var(--ease-out);
  --t-slow:   var(--dur-slow)   var(--ease-out);
  --t-spring: var(--dur-normal) var(--ease-spring);
}
@media (prefers-reduced-motion: reduce) {
  :root {
    --dur-micro: 1ms; --dur-fast: 1ms;
    --dur-normal: 1ms; --dur-slow: 1ms; --dur-lazy: 1ms;
  }
}`,
        },
    ],
});
