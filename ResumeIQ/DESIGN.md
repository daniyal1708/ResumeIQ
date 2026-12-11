# ResumeIQ Design System

## Direction

ResumeIQ is a dark editorial career workbench for reading resume evidence, reviewing suggested edits, comparing a document with a role description, and exporting a clean copy. The interface prioritizes legibility, provenance, and user control over dashboard decoration.

## Palette

- Ground: `#0D1114`
- Matte slate surface: `#141A1F`
- Raised surface: `#1A2228`
- Structural rule: `#222B33`
- Primary text: `#F1F5F9`
- Paper white: `#FAF9F6` (document previews only)
- Secondary text: `#94A3B8`
- Muted text: `#8492A1`
- Primary accent: `#10B981` (emerald-teal)
- Active accent: `#34D399`
- Warning: `#F59E0B` (warm amber)
- Error: `#F87171`

Keep the application canvas dark. Restrict paper white to document previews, teal to actions and active states, and amber to warnings or experimental writing signals. Do not use purple or blue gradients.

## Typography

- Interface: Segoe UI/system sans, with Georgia for editorial headings.
- Scores and compact telemetry: Cascadia Code or system monospace.
- Document preview: readable, high-contrast document typography on paper white.
- Keep headings concise and body copy comfortably spaced; use short line lengths for guidance and wider work areas for documents.

## Layout

- A responsive top workspace navigation replaces the persistent sidebar.
- Landing page: editorial introduction, an interactive document sample, and a concise three-step method.
- Analysis: score reasons and phrase review beside a live, single-column paper preview.
- Job-description tailoring: role input and evidence-backed suggestions beside transparent keyword-alignment estimates.
- Converter: source text and format controls beside the formatted output preview.
- On narrow screens, stack workbench panes and preserve the order of source, decision, then preview.

## Components

- Use thin structural rules and square or modestly rounded corners.
- Primary controls are solid teal with dark, legible text; disabled controls remain clearly distinguishable.
- Secondary controls use outlined slate; focus states use a visible teal outline.
- Use lists, dividers, and aligned measurements instead of repeated card grids.
- Every proposed edit stays adjacent to its source, rationale, and accept/revert/edit controls.
- Paper-white surfaces belong only to the document preview, never app chrome.

## States and truth

- Loading, disabled, error, warning, success, empty, selected, and drag-over states must be distinguishable.
- AI-style likelihood and human-authenticity values are subjective signals, not proof of authorship.
- ATS readiness and role keyword coverage are estimates, not official ATS results or hiring probabilities.
- Keep score caveats near the relevant readout. Never invent experience, qualifications, outcomes, vacancies, or hiring claims.

## Motion

- Use brief transitions for selection, inline edits, drag state, and loading feedback.
- Respect reduced-motion preferences.
- Avoid autoplay, animated score rings, and page-load choreography.

## Anti-goals

- No light application backgrounds.
- No purple/blue AI gradients or glassmorphism.
- No generic SaaS card grids or decorative telemetry.
- No job-tracking / Applications interface.
- No unsupported ATS, authorship, vacancy, or employment claims.
