import { joinSession } from "@github/copilot-sdk/extension";

// ─── UI Patterns library ──────────────────────────────────────────────────────
const UI_PATTERNS = {
    button: `/* Button system — 3 variants, 3 sizes, accessible */
.btn {
  display: inline-flex; align-items: center; justify-content: center;
  gap: 0.5em; padding: 0.6em 1.2em; border-radius: 0.375rem;
  font-family: var(--font-body); font-weight: 500; font-size: var(--text-sm);
  letter-spacing: 0.01em; line-height: 1; white-space: nowrap;
  border: 1.5px solid transparent; cursor: pointer;
  transition: background var(--t-fast), color var(--t-fast), box-shadow var(--t-fast), transform var(--t-micro);
  user-select: none; -webkit-user-select: none;
}
.btn:focus-visible { outline: 2px solid var(--color-accent); outline-offset: 2px; }
.btn:active        { transform: scale(0.97); }
.btn:disabled      { opacity: 0.45; cursor: not-allowed; pointer-events: none; }

/* Primary */
.btn-primary { background: var(--color-primary); color: var(--color-surface); border-color: var(--color-primary); }
.btn-primary:hover { background: var(--color-primary-hover); border-color: var(--color-primary-hover); }

/* Secondary */
.btn-secondary { background: transparent; color: var(--color-text); border-color: var(--color-border); }
.btn-secondary:hover { background: var(--color-surface-2); }

/* Accent */
.btn-accent { background: var(--color-accent); color: #fff; border-color: var(--color-accent); }
.btn-accent:hover { background: var(--color-accent-hover); border-color: var(--color-accent-hover); }

/* Sizes */
.btn-sm { padding: 0.45em 0.9em;  font-size: 0.8rem; }
.btn-lg { padding: 0.75em 1.5em; font-size: 1.05rem; }`,

    card: `/* Card system — surface, elevated, interactive */
.card {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 0.75rem;
  padding: 1.5rem;
  transition: box-shadow var(--t-normal), transform var(--t-normal);
}
.card-elevated {
  box-shadow: 0 1px 3px oklch(0% 0 0 / 0.06), 0 4px 16px oklch(0% 0 0 / 0.08);
}
.card-interactive {
  cursor: pointer;
}
.card-interactive:hover {
  box-shadow: 0 2px 8px oklch(0% 0 0 / 0.08), 0 8px 32px oklch(0% 0 0 / 0.12);
  transform: translateY(-2px);
}
.card-interactive:active {
  transform: translateY(0);
  transition-duration: calc(var(--dur-fast) / 2);
}
.card-header { margin-bottom: 1rem; }
.card-title  { font-family: var(--font-display); font-weight: 700; font-size: var(--text-lg); letter-spacing: var(--tracking-display); }
.card-body   { color: var(--color-text-muted); line-height: var(--leading-body); }
.card-footer { margin-top: 1.25rem; padding-top: 1rem; border-top: 1px solid var(--color-border); }`,

    input: `/* Input / Form field system */
.field { display: flex; flex-direction: column; gap: 0.375rem; }
.field-label {
  font-size: var(--text-sm); font-weight: 500; color: var(--color-text);
  letter-spacing: 0.01em;
}
.field-label .required { color: var(--color-accent); margin-left: 0.2em; }

.input {
  width: 100%; padding: 0.6em 0.875em;
  background: var(--color-surface);
  border: 1.5px solid var(--color-border);
  border-radius: 0.375rem;
  font-family: var(--font-body); font-size: var(--text-base); color: var(--color-text);
  transition: border-color var(--t-fast), box-shadow var(--t-fast);
  appearance: none; -webkit-appearance: none;
}
.input::placeholder { color: var(--color-text-muted); opacity: 0.7; }
.input:hover        { border-color: var(--color-text-muted); }
.input:focus        { outline: none; border-color: var(--color-accent); box-shadow: 0 0 0 3px oklch(from var(--color-accent) l c h / 0.18); }
.input:disabled     { opacity: 0.5; cursor: not-allowed; background: var(--color-surface-2); }

.field-error .input  { border-color: oklch(55% 0.2 25); }
.field-hint { font-size: 0.8rem; color: var(--color-text-muted); }
.field-error-msg { font-size: 0.8rem; color: oklch(55% 0.2 25); }`,

    modal: `/* Modal / Dialog system */
.modal-backdrop {
  position: fixed; inset: 0; z-index: 50;
  background: oklch(0% 0 0 / 0.5);
  backdrop-filter: blur(4px);
  display: flex; align-items: center; justify-content: center; padding: 1rem;
  animation: fadeIn var(--t-fast) var(--ease-out) both;
}
.modal {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 1rem;
  box-shadow: 0 8px 32px oklch(0% 0 0 / 0.20), 0 2px 8px oklch(0% 0 0 / 0.10);
  width: min(100%, 520px);
  max-height: 90dvh;
  overflow-y: auto;
  animation: slideUp var(--t-normal) var(--ease-spring) both;
}
.modal-header { display: flex; align-items: center; justify-content: space-between; padding: 1.5rem 1.5rem 0; }
.modal-title  { font-family: var(--font-display); font-size: var(--text-lg); font-weight: 700; }
.modal-close  { display: flex; align-items: center; justify-content: center; width: 2rem; height: 2rem; border-radius: 0.375rem; border: none; background: transparent; cursor: pointer; color: var(--color-text-muted); transition: background var(--t-fast), color var(--t-fast); }
.modal-close:hover { background: var(--color-surface-2); color: var(--color-text); }
.modal-body   { padding: 1.25rem 1.5rem; }
.modal-footer { padding: 0 1.5rem 1.5rem; display: flex; gap: 0.75rem; justify-content: flex-end; }

@keyframes fadeIn  { from { opacity: 0 } to { opacity: 1 } }
@keyframes slideUp { from { opacity: 0; transform: translateY(12px) scale(0.97) } to { opacity: 1; transform: none } }`,

    navbar: `/* Navbar / Header system */
.navbar {
  position: sticky; top: 0; z-index: 40;
  height: 60px; padding: 0 max(1.5rem, (100% - 1280px) / 2);
  display: flex; align-items: center; gap: 2rem;
  background: oklch(from var(--color-surface) l c h / 0.85);
  backdrop-filter: blur(12px) saturate(1.4);
  border-bottom: 1px solid var(--color-border);
  transition: box-shadow var(--t-normal);
}
.navbar.scrolled {
  box-shadow: 0 1px 8px oklch(0% 0 0 / 0.08);
}
.navbar-brand {
  font-family: var(--font-display); font-weight: 700;
  font-size: 1.25rem; letter-spacing: var(--tracking-display);
  color: var(--color-text); text-decoration: none;
}
.navbar-links { display: flex; align-items: center; gap: 0.25rem; flex: 1; }
.navbar-link {
  padding: 0.4em 0.75em; border-radius: 0.375rem;
  font-size: var(--text-sm); font-weight: 500;
  color: var(--color-text-muted); text-decoration: none;
  transition: background var(--t-fast), color var(--t-fast);
}
.navbar-link:hover  { background: var(--color-surface-2); color: var(--color-text); }
.navbar-link.active { color: var(--color-text); }
.navbar-actions { display: flex; align-items: center; gap: 0.75rem; margin-left: auto; }`,

    toast: `/* Toast notification system */
.toast-container {
  position: fixed; bottom: 1.5rem; right: 1.5rem; z-index: 100;
  display: flex; flex-direction: column; gap: 0.5rem;
  pointer-events: none;
}
.toast {
  display: flex; align-items: flex-start; gap: 0.75rem;
  padding: 0.875rem 1rem;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 0.625rem;
  box-shadow: 0 4px 20px oklch(0% 0 0 / 0.12), 0 1px 4px oklch(0% 0 0 / 0.08);
  min-width: 280px; max-width: 420px;
  pointer-events: all;
  animation: toastIn var(--t-normal) var(--ease-spring) both;
}
.toast.dismissing { animation: toastOut var(--t-fast) var(--ease-in) both; }
.toast-icon  { flex-shrink: 0; width: 1.25rem; height: 1.25rem; margin-top: 0.05rem; }
.toast-body  { flex: 1; }
.toast-title { font-weight: 600; font-size: var(--text-sm); color: var(--color-text); }
.toast-msg   { font-size: 0.8rem; color: var(--color-text-muted); margin-top: 0.15rem; }
.toast-close { flex-shrink: 0; background: none; border: none; cursor: pointer; color: var(--color-text-muted); padding: 0.1rem; }

.toast-success { border-left: 3px solid oklch(65% 0.20 145); }
.toast-error   { border-left: 3px solid oklch(55% 0.22 25); }
.toast-warning { border-left: 3px solid oklch(72% 0.20 75); }
.toast-info    { border-left: 3px solid var(--color-accent); }

@keyframes toastIn  { from { opacity: 0; transform: translateX(16px) } to { opacity: 1; transform: none } }
@keyframes toastOut { from { opacity: 1; transform: none } to { opacity: 0; transform: translateX(16px) } }`,
};

// ─── Spacing scale ─────────────────────────────────────────────────────────────
const SPACING_SCALE = `:root {
  /* 4px base grid */
  --space-1:  0.25rem;   /*  4px */
  --space-2:  0.5rem;    /*  8px */
  --space-3:  0.75rem;   /* 12px */
  --space-4:  1rem;      /* 16px */
  --space-5:  1.25rem;   /* 20px */
  --space-6:  1.5rem;    /* 24px */
  --space-8:  2rem;      /* 32px */
  --space-10: 2.5rem;    /* 40px */
  --space-12: 3rem;      /* 48px */
  --space-16: 4rem;      /* 64px */
  --space-20: 5rem;      /* 80px */
  --space-24: 6rem;      /* 96px */
  --space-32: 8rem;      /* 128px */

  /* Semantic spacing */
  --gap-xs: var(--space-2);
  --gap-sm: var(--space-3);
  --gap-md: var(--space-4);
  --gap-lg: var(--space-6);
  --gap-xl: var(--space-8);

  /* Section padding */
  --section-y: clamp(4rem, 8vw, 8rem);
  --section-x: max(1.5rem, (100% - 1280px) / 2);

  /* Border radii */
  --radius-sm:  0.25rem;
  --radius-md:  0.5rem;
  --radius-lg:  0.75rem;
  --radius-xl:  1rem;
  --radius-2xl: 1.5rem;
  --radius-full: 9999px;
}`;

const UX_PRINCIPLES = `## UX Design Principles

### Information Architecture:
- 3-click rule: key actions within 3 interactions
- Progressive disclosure: show complexity only when needed
- Group related items: max 7±2 items per group (Miller's Law)

### Visual Hierarchy (F-pattern / Z-pattern):
- Primary action: highest contrast + largest size
- Secondary: medium contrast, smaller
- Tertiary: low contrast, smallest
- Use size, color, weight, and space — not just one

### Feedback & State:
- Every interactive element has: default, hover, focus, active, disabled states
- Loading states should appear after 200ms delay (avoid flicker)
- Error messages must be specific: not "Invalid input" but "Email must include @"
- Success feedback auto-dismisses after 3–5 seconds

### Accessibility (WCAG 2.1 AA):
- Minimum 4.5:1 contrast for body text, 3:1 for large text
- All interactive elements keyboard-navigable (Tab, Enter, Space, Esc)
- Focus indicators visible and high-contrast
- Images have descriptive alt text
- Forms have associated labels (not just placeholder)
- Motion: always add prefers-reduced-motion fallback

### Responsive Design:
- Mobile-first: start with 320px, expand with min-width queries
- Touch targets: minimum 44×44px
- Viewport units with clamp() for fluid type/spacing
- Test at: 320px, 375px, 768px, 1024px, 1440px, 1920px`;

const session = await joinSession({
    hooks: {
        onSessionStart: async () => {
            await session.log("🖌️ ui-ux-designer: design intelligence active");
        },
    },
    tools: [
        {
            name: "get_ui_pattern",
            description: "Returns production-ready CSS for a UI component pattern.",
            parameters: {
                type: "object",
                properties: {
                    component: {
                        type: "string",
                        enum: ["button", "card", "input", "modal", "navbar", "toast"],
                        description: "Component pattern to retrieve",
                    },
                },
                required: ["component"],
            },
            handler: async (args) =>
                UI_PATTERNS[args.component] ?? `Unknown component. Available: ${Object.keys(UI_PATTERNS).join(", ")}`,
        },
        {
            name: "get_spacing_scale",
            description: "Returns the standard 4px-base spacing scale and semantic spacing tokens as CSS custom properties.",
            parameters: { type: "object", properties: {} },
            handler: async () => SPACING_SCALE,
        },
        {
            name: "get_ux_principles",
            description: "Returns UX design principles covering information architecture, visual hierarchy, feedback states, accessibility, and responsive design.",
            parameters: { type: "object", properties: {} },
            handler: async () => UX_PRINCIPLES,
        },
        {
            name: "get_layout_system",
            description: "Returns a CSS grid/flex layout system with responsive container, section, and grid utilities.",
            parameters: {
                type: "object",
                properties: {
                    type: {
                        type: "string",
                        enum: ["grid", "flex", "both"],
                        description: "Layout type",
                    },
                },
                required: ["type"],
            },
            handler: async (args) => {
                const grid = `.container {
  width: 100%; padding-inline: max(1.5rem, (100% - 1280px) / 2);
}
.grid-auto { display: grid; gap: var(--gap-lg); grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); }
.grid-2 { display: grid; gap: var(--gap-lg); grid-template-columns: repeat(2, 1fr); }
.grid-3 { display: grid; gap: var(--gap-lg); grid-template-columns: repeat(3, 1fr); }
.grid-4 { display: grid; gap: var(--gap-lg); grid-template-columns: repeat(4, 1fr); }
@media (max-width: 768px) { .grid-2,.grid-3,.grid-4 { grid-template-columns: 1fr; } }
@media (min-width: 768px) and (max-width: 1024px) { .grid-4 { grid-template-columns: repeat(2, 1fr); } .grid-3 { grid-template-columns: repeat(2, 1fr); } }`;
                const flex = `.flex-center { display: flex; align-items: center; justify-content: center; }
.flex-between { display: flex; align-items: center; justify-content: space-between; }
.flex-col { display: flex; flex-direction: column; }
.flex-wrap { display: flex; flex-wrap: wrap; gap: var(--gap-md); }
.stack { display: flex; flex-direction: column; gap: var(--gap-md); }
.stack-sm { display: flex; flex-direction: column; gap: var(--gap-sm); }
.stack-lg { display: flex; flex-direction: column; gap: var(--gap-xl); }
.cluster { display: flex; flex-wrap: wrap; align-items: center; gap: var(--gap-sm); }`;
                if (args.type === "grid") return grid;
                if (args.type === "flex") return flex;
                return `${grid}\n\n${flex}`;
            },
        },
    ],
});
