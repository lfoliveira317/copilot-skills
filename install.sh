#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# Copilot CLI Skills — Installer
# Installs extensions to ~/.copilot/extensions/ for user-scoped access
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
EXT_SRC="$REPO_DIR/extensions"
EXT_DST="$HOME/.copilot/extensions"

# ── Colors ────────────────────────────────────────────────────────────────────
GREEN="\033[0;32m"; YELLOW="\033[1;33m"; RED="\033[0;31m"; CYAN="\033[0;36m"; RESET="\033[0m"
info()    { echo -e "${CYAN}[info]${RESET}  $*"; }
success() { echo -e "${GREEN}[ok]${RESET}    $*"; }
warn()    { echo -e "${YELLOW}[warn]${RESET}  $*"; }
error()   { echo -e "${RED}[error]${RESET} $*"; }

# ── Argument parsing ──────────────────────────────────────────────────────────
INSTALL_ALL=true
SELECTED=()
UNINSTALL=false
LIST=false

for arg in "$@"; do
    case "$arg" in
        --uninstall)     UNINSTALL=true ;;
        --list)          LIST=true ;;
        frontend-design|planning-with-files|ui-ux-designer|browser-use|web-quality-audit)
            INSTALL_ALL=false; SELECTED+=("$arg") ;;
        --help|-h)
            echo "Usage: ./install.sh [extension...] [--uninstall] [--list]"
            echo ""
            echo "Extensions:"
            echo "  frontend-design      Anti-AI-slop design rules + color/typography tools"
            echo "  planning-with-files  Manus-style task_plan.md / findings.md persistence"
            echo "  ui-ux-designer       UI patterns, spacing, UX principles"
            echo "  browser-use          Headless browser screenshot & analysis"
            echo "  web-quality-audit    WCAG 2.1, SEO, and performance auditing"
            echo ""
            echo "Examples:"
            echo "  ./install.sh                        # Install all"
            echo "  ./install.sh frontend-design        # Install one"
            echo "  ./install.sh --uninstall            # Remove all"
            echo "  ./install.sh browser-use --uninstall"
            exit 0 ;;
        *) warn "Unknown argument: $arg"; exit 1 ;;
    esac
done

# ── List mode ─────────────────────────────────────────────────────────────────
if $LIST; then
    echo ""
    echo -e "${CYAN}Installed Copilot CLI skills:${RESET}"
    if [[ -d "$EXT_DST" ]]; then
        for dir in "$EXT_DST"/*/; do
            [[ -f "$dir/extension.mjs" ]] && echo "  ✅ $(basename "$dir")"
        done
    else
        echo "  (none — $EXT_DST does not exist)"
    fi
    echo ""
    echo -e "${CYAN}Available in this repo:${RESET}"
    for dir in "$EXT_SRC"/*/; do
        echo "  📦 $(basename "$dir")"
    done
    echo ""
    exit 0
fi

# ── Determine targets ─────────────────────────────────────────────────────────
if $INSTALL_ALL; then
    mapfile -t TARGETS < <(ls -d "$EXT_SRC"/*/ | xargs -I{} basename {})
else
    TARGETS=("${SELECTED[@]}")
fi

echo ""
echo -e "${CYAN}═══════════════════════════════════════════${RESET}"
echo -e "${CYAN}  Copilot CLI Skills Installer${RESET}"
echo -e "${CYAN}═══════════════════════════════════════════${RESET}"
echo ""

# ── Uninstall ─────────────────────────────────────────────────────────────────
if $UNINSTALL; then
    for ext in "${TARGETS[@]}"; do
        target="$EXT_DST/$ext"
        if [[ -d "$target" ]]; then
            rm -rf "$target"
            success "Removed $ext"
        else
            warn "$ext not installed, skipping"
        fi
    done
    echo ""
    echo -e "${GREEN}✅ Uninstall complete.${RESET}"
    echo ""
    exit 0
fi

# ── Install ───────────────────────────────────────────────────────────────────
mkdir -p "$EXT_DST"

for ext in "${TARGETS[@]}"; do
    src="$EXT_SRC/$ext"
    dst="$EXT_DST/$ext"

    if [[ ! -d "$src" ]]; then
        warn "Extension not found in repo: $ext"
        continue
    fi

    if [[ -d "$dst" ]]; then
        # Update existing
        cp -r "$src/." "$dst/"
        success "Updated    $ext  →  $dst"
    else
        cp -r "$src" "$dst"
        success "Installed  $ext  →  $dst"
    fi
done

echo ""
echo -e "${GREEN}✅ Done! Restart Copilot CLI (or run /clear) to activate extensions.${RESET}"
echo ""
echo -e "${CYAN}Installed extensions:${RESET}"
for ext in "${TARGETS[@]}"; do
    [[ -d "$EXT_DST/$ext" ]] && echo "  🟢 $ext"
done
echo ""
