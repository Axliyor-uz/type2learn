/**
 * The colours, sizes and fonts of this app for the Astryx components. The colours
 * are the ones from app/globals.css. After a change here, make the built files again:
 *
 *   npx @astryxdesign/cli@0.7.35 theme build theme/source.ts --out theme/quillcrest.css
 */
import { defineTheme } from "@astryxdesign/core/theme";

const ink = "#121a26";
const inkRaised = "#1a2534";
const inkHigh = "#26344a";
const line = "#3a4a62";
const paper = "#f1ebdd";
const paperSoft = "#bcc5d1";
const paperFaint = "#93a0b3";
const crest = "#efa771";
const nib = "#7ea2f5";
const good = "#8fd6a3";
const goodDeep = "#1b382d";
const bad = "#ff958c";
const badDeep = "#43262f";
const warm = "#f0c987";
const warmDeep = "#3d3424";
const nibDeep = "#22304f";

const fonts = "var(--font-commissioner, Commissioner), ui-sans-serif, system-ui, sans-serif";

/** The app is always dark. */
export const colorModes = ["dark"];

export const quillcrestTheme = defineTheme({
  name: "quillcrest",
  typography: { scale: { base: 16, ratio: 1.2 } },
  radius: { base: 4, multiplier: 1 },
  tokens: {
    "--font-family-body": fonts,
    "--font-family-heading": fonts,

    "--size-element-sm": "36px",
    "--size-element-md": "44px",
    "--size-element-lg": "52px",
    "--radius-container": "16px",

    "--color-accent": crest,
    "--color-accent-muted": "#efa77126",
    "--color-on-accent": ink,
    "--color-text-accent": crest,
    "--color-icon-accent": crest,
    "--color-neutral": "#8fb0dc26",
    "--focus-outline-color": nib,

    "--color-background-body": ink,
    "--color-background-surface": inkRaised,
    "--color-background-card": inkRaised,
    "--color-background-popover": inkHigh,
    "--color-background-muted": "#8fb0dc14",
    "--color-background-inverted": paper,
    "--color-overlay": "#0a0f18b8",
    "--color-overlay-hover": "#f1ebdd12",
    "--color-overlay-pressed": "#f1ebdd21",

    "--color-text-primary": paper,
    "--color-text-secondary": paperSoft,
    "--color-text-disabled": paperFaint,
    "--color-icon-primary": paper,
    "--color-icon-secondary": paperSoft,
    "--color-icon-disabled": paperFaint,

    "--color-border": line,
    "--color-border-emphasized": "#56698a",
    "--color-border-control": "#6f83a3",
    "--color-track": line,
    "--color-skeleton": inkHigh,
    "--color-shadow": "#05080e80",

    "--color-info": nib,
    "--color-on-info": ink,
    "--color-info-muted": nibDeep,
    "--color-text-info": "#a9c0f8",
    "--color-on-info-muted": "#a9c0f8",
    "--color-success": good,
    "--color-on-success": ink,
    "--color-success-muted": goodDeep,
    "--color-text-success": good,
    "--color-on-success-muted": good,
    "--color-warning": warm,
    "--color-on-warning": ink,
    "--color-warning-muted": warmDeep,
    "--color-text-warning": warm,
    "--color-on-warning-muted": warm,
    "--color-error": bad,
    "--color-on-error": ink,
    "--color-error-muted": badDeep,
    "--color-text-error": bad,
    "--color-on-error-muted": bad,
  },
  components: {
    button: { "size:md": { paddingInline: "16px" }, "size:lg": { paddingInline: "24px" } },
    // The chosen one is paper with ink, like a written card.
    "segmented-control-item": {
      selected: { backgroundColor: paper, color: ink },
    },
  },
});
