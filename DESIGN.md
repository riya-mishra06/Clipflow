# Clipflow Creator Studio — Master Design System (`DESIGN.md`)

**Design System Name:** Studio Obsidian  
**Stitch Reference:** `projects/7193177268084455593` (`assets/2fe3273bd7cf42dca6c8ce0d826f87f9`)  
**Screen Inventory Reference:** [SCREEN_INVENTORY.md](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/SCREEN_INVENTORY.md) (**81** standalone screens across **18** modules; reconciled against all **153** `CF-001`–`CF-153` roadmap views)  
**Mode:** Engineered Dark Mode (`class="dark"`, `colorMode: DARK`)

---

## 1. Brand Identity & Aesthetic Principles

Clipflow Creator Studio is a desktop-first, local-first creator operating system: professional post-production editing suite meets restrained editorial workspace.

- **Calibration Targets:** Information density `7/10` (Native Video Editor `9/10`), layout variance `6/10`, motion `4/10`. Prioritize media, readable workflows, and actionable operational data over decorative dashboards.
- **Atmospheric Depth:** Matte obsidian ground canvases (`#0c0e13` / `#111318`) layered beneath crisp `#1a1b21`–`#1e1f25` cards and frosted glass headers/drawers.
- **Controlled Luminescence:** Electric violet (`#d0bcff` / `#8b5cf6` / `#a078ff`) reserved for primary actions, active navigation, playheads, and focus rings.
- **Hardware-Calibrated Precision:** Compact, high-contrast typography, 1px hairline borders (`outline-variant`), and `tabular-nums` alignment on all timecodes, budgets, IDs, and analytics.

---

## 2. Unified Color Palette & Tokens (Studio Obsidian)

> **Consistency Rule:** All 81 screens MUST use the verified **Studio Obsidian** Material 3 dark token set below. Custom ad-hoc palettes (such as Screen 16's `obsidian-*` namespace) are retired and mapped to these canonical tokens.

### Surface & Canvas Hierarchy
| Role | Token | Hex | Usage |
|---|---|---|---|
| Ground Canvas | `surface-container-lowest` | `#0c0e13` | `<body>` ground background, inset timeline tracks, video letterbox |
| Base Surface | `surface` / `background` / `surface-dim` | `#111318` | App shell backdrop, secondary canvas panels |
| Level 1 Card | `surface-container-low` | `#1a1b21` | Sidebar rail, primary cards, kanban columns, stat tiles |
| Level 2 Container | `surface-container` | `#1e1f25` | Input fields, table headers, nested panels |
| Level 3 Elevated | `surface-container-high` | `#282a2f` | Hover states, popovers, dropdowns, active toolbar pills |
| Level 4 Highest | `surface-container-highest` / `surface-variant` | `#33353a` | Active dividers, pressed states, scrollbar thumbs |
| Bright Surface | `surface-bright` | `#37393f` | Highlighted interactive surfaces |

### Text & Borders
| Role | Token | Hex | Usage |
|---|---|---|---|
| Text Primary | `on-surface` / `on-background` | `#e2e2e9` | Primary headings, body copy, active nav labels |
| Text Secondary | `on-surface-variant` | `#cbc3d7` | Supporting metadata, table headers, inactive nav labels |
| Text Muted | `outline` | `#958ea0` | Placeholders, keyboard shortcut hints, timestamps |
| Hairline Border | `outline-variant` | `#494454` | Default `1px` borders (`border-outline-variant/40`) |

### Accent & Functional Signals
| Role | Token | Hex | Usage |
|---|---|---|---|
| Primary Accent | `primary` | `#d0bcff` | Primary buttons (`text-on-primary` `#3c0091`), active links, focus rings |
| Primary Container | `primary-container` | `#a078ff` | Hover/active primary states (`on-primary-container` `#340080`) |
| Brand Violet (Glow) | `brand-violet` | `#8b5cf6` | Focus halos (`rgba(139, 92, 246, 0.25)`), playhead flare, active studio borders |
| Secondary | `secondary` / `secondary-container` | `#cebdff` / `#4f319c` | Secondary badges, subtle highlights (`on-secondary-container` `#bea8ff`) |
| Success / Ready | `tertiary` / `tertiary-container` | `#4edea3` / `#00a572` | Verified earnings, completed renders, high virality (`on-tertiary` `#003824`) |
| Error / Blocked | `error` / `error-container` | `#ffb4ab` / `#93000a` | Failed jobs, budget exceeded, validation errors (`on-error` `#690005`) |

> **Status Pairing Rule:** Semantic error/warning/success colors are used **only** for actual statuses and must always be paired with text labels and/or icons (never color alone).

---

## 3. Typography System

- **Display & Headings:** `Plus Jakarta Sans` (`600`, `700`) — tight tracking, sentence case, meaningful action labels.
- **Body, UI Controls & Labels:** `Inter` (`400`, `500`, `600`, `700`) — `65ch` maximum prose width for readable briefs, descriptions, and documentation.
- **Timecodes, Costs, IDs & Dense Numeric Data:** `Inter` with `font-variant-numeric: tabular-nums` (`code-timecode`). *(Removes `JetBrains Mono` drift from S16/S17.)*
- **Icons:** Single `Material Symbols Outlined` stylesheet (`opsz 20..48`, `wght 100..700`, `FILL 0..1`), always paired with text labels in navigation and row actions (or `aria-label` + tooltip for compact icon controls).

| Token | Font | Size / Line Height | Weight | Tracking |
|---|---|---:|---:|---:|
| `display-lg` | Plus Jakarta Sans | `48px / 56px` | `700` | `-0.03em` |
| `headline-xl` | Plus Jakarta Sans | `32px / 40px` | `600` | `-0.02em` |
| `headline-lg` | Plus Jakarta Sans | `24px / 32px` | `600` | `-0.015em` |
| `headline-md` | Plus Jakarta Sans | `20px / 28px` | `600` | `-0.01em` |
| `title-lg` | Inter | `18px / 26px` | `600` | `-0.01em` |
| `title-md` | Inter | `16px / 24px` | `500` | `-0.005em` |
| `body-lg` | Inter | `16px / 24px` | `400` | `0em` |
| `body-md` | Inter | `14px / 20px` | `400` | `0em` |
| `body-sm` | Inter | `12px / 18px` | `400` | `0.01em` |
| `label-md` | Inter | `12px / 16px` | `600` | `0.04em` |
| `label-sm` | Inter | `11px / 14px` | `500` | `0.03em` |
| `code-timecode` | Inter (`tabular-nums`) | `13px / 18px` | `500` | `0.02em` |

---

## 4. Unified Navigation Structure (All 18 Modules)

> **Consistency Rule:** Every authenticated page (`SCR-04`–`SCR-81`) shares **one** canonical App Shell. Auth pages (`SCR-01`–`SCR-03`) use a centered, distraction-free layout without sidebar or app header.

### App Shell Geometry (Preserved)
- **Left Sidebar Rail (`<aside>`):** Fixed `240px` (`w-60`) expanded / `64px` (`w-16`) collapsed on Desktop; `bg-surface-container-low` (`#1a1b21`), `border-r border-outline-variant/40`, `z-50`.
- **Brand Header (Top of Sidebar):** Icon `movie_edit` + **`Clipflow Studio`**.
- **Sticky Top Header (`<header>`):** Fixed `64px` (`h-16`), `left-60 right-0`, `bg-surface-container-lowest/80 backdrop-blur-xl`, `border-b border-outline-variant/40`, `px-space-lg`, `z-40`. Contains:
  1. **Breadcrumb Trail** (required on every view)
  2. **Workspace Switcher** pill (`Gaming`, `Fashion`, `Beauty`, `AI Viral`, `Affiliate`)
  3. **Global Search (`⌘K`)** bar
  4. **Active Jobs** live indicator (links to `/jobs`)
  5. **Notifications** bell with unread count (links to `/notifications`)
  6. **User Profile** menu

### Canonical Sidebar Groups (Covering All 18 Modules)
1. **Core:** `Dashboard` (`/dashboard`) · `Workspaces` (`/workspaces`) · `Projects` (`/projects`)
2. **Production & Studios:** `Asset Library` (`/assets`) · `Audio & Voiceover` (`/audio`) · `Motion & Toolkit` (`/toolkit` → `/motion`) · `Templates & Exports` (`/templates` → `/exports`) · `Reference Library` (`/reference-library`)
3. **AI & Growth:** `AI Assistant` (`/ai-assistant`) · `Trend Discovery` (`/trends`) · `Campaigns` (`/campaigns` → Saved, Sources, Submissions) · `Affiliates` (`/affiliates`)
4. **Distribution & Business:** `Calendar & Publish` (`/calendar` → Composer, History) · `Social Accounts` (`/social-accounts`) · `Analytics` (`/analytics`) · `Finance & Budgets` (`/finance`)
5. **System & Learning (Pinned Footer):** `Background Jobs` (`/jobs`) · `Learning Hub` (`/learning`) · `Settings` (`/settings`)

---

## 5. Layout, Grid, Spacing & Responsive Rules

- **8pt Base Grid:** `4px` (`space-2xs`), `8px` (`space-xs`), `12px` (`space-sm`), `16px` (`space-md`), `24px` (`space-lg`), `32px` (`space-xl`), `48px` (`space-2xl`), `64px` (`h-16` header).
- **12-Column Grid:** Standard pages use `max-w-[1600px] mx-auto px-space-lg py-space-lg` inside `pl-60 pt-16`. Full-bleed editing/studio workspaces (`SCR-24..28`, `SCR-29`, `SCR-46`) use `w-full h-[calc(100dvh-4rem)]` with step navigation, main preview/work area, contextual `320px` inspector dock, and persistent save/status indicator.
- **Dashboard Layout:** Asymmetric creation launcher + operational summary (recent projects, active jobs, schedule, earnings/budget) — never a decorative marketing hero.
- **Responsive (`< 768px`):** Collapse to single column, replace sidebar with drawer menu, stack editor panels with accessible timecode controls, and prevent page-level horizontal overflow (`overflow-x-auto` on tables only).
- **Scrollbars:** Subtle `6px` dark scrollbar (`track: #0c0e13`, `thumb: #33353a`, `rounded-full`) globally.

---

## 6. Stricter Component Rules

- **Buttons:** `40px` height (`h-10`) on desktop, `44px` minimum touch target on mobile, `8px` radius (`rounded-lg`), **one primary action per view**, tactile `1px` press (`active:translate-y-px`).
  - *Primary:* `bg-primary text-on-primary hover:bg-primary-container hover:text-on-primary-container`
  - *Secondary / Glass:* `bg-surface-container-high border border-outline-variant/40 text-on-surface`
  - *Ghost:* `bg-transparent text-on-surface-variant hover:bg-surface-container-high/50`
  - *Destructive:* `bg-error-container text-on-error-container`
- **Forms & Inputs:** Visible `<label>`, helper text, and inline validation errors. Inputs use `h-11 px-space-sm rounded-lg bg-surface-container border border-outline-variant/40 focus:border-primary focus:ring-2 focus:ring-primary/20`.
- **Panels & Lists:** `8–12px` radius (`rounded-lg` / `rounded-xl`), `1px` subtle borders, no excessive drop shadows. Dense lists use `1px` dividers (`divide-y divide-outline-variant/30`) rather than nested cards.
- **Tables:** Must support sorting, filters, row selection, pagination, and clear row actions.
- **Media & Timeline:** Thumbnails retain natural aspect ratio (`9:16` / `16:9`); video preview uses letterboxing (`object-contain bg-surface-container-lowest`). Timeline includes time ruler, playhead, track labels, and keyboard controls.
- **Dialogs vs. Drawers:** Use **Dialogs** for confirmations and cost/publishing approvals; use **Drawers** for contextual inspection (job logs, transaction details, asset picker).
- **Truthfulness, Security & Disabled States:**
  - Show `queued / running / failed / cancelled / recovered` states and **actual progress only**.
  - Disabled controls must explain missing permissions or dependencies.
  - **Never display credentials, API keys, or OAuth secrets.**

---

## 7. Motion, Accessibility & Design Anti-Patterns

- **Motion & Accessibility:**
  - Spring `stiffness: 100, damping: 20`; `120–220ms` transitions (`transform` and `opacity` only); respect `prefers-reduced-motion`.
  - Loop only meaningful active processing indicators and skeleton shimmer — zero distracting idle animations during editing.
  - Full keyboard navigation, visible focus rings, WCAG AA contrast, labeled controls, and `aria-live` status announcements.
- **Strictly Forbidden Anti-Patterns:**
  - No emojis in UI
  - No generic AI marketing copy or centered marketing heroes
  - No pure `#000000` black, no neon glows, no gradient headlines, no custom cursors, no overlapping content
  - No equal three-card feature rows
  - No fake metrics, invented testimonials, broken image URLs, or invented connected accounts/earnings/job progress
  - Preview/fixture data must be explicitly labeled as preview data, never presented as live records.

---

## 8. Resolution of 28-Screen Audit Inconsistencies

| Audit Finding | Affected Screens | Canonical Resolution |
|---|---|---|
| Custom `obsidian-*` Tailwind theme & 11-item nav | S16 (`Asset Library`) | Migrate to canonical M3 `Studio Obsidian` tokens & 18-module nav |
| Broken 7-item sidebar & `v2.4` branding | S21 (`Calendar & Deadlines`) | Replace with canonical `240px` sidebar & `Clipflow Studio` branding |
| `w-64` sidebar & `pl-64` offset | S17 (`Asset Details`) | Standardize to `w-60` (`240px`) and `pl-60` |
| `JetBrains Mono` font drift | S16, S17 | Use `Inter` + `tabular-nums` (`code-timecode`) |
| `<body>` background drift (`#0c0e13` vs `#111318`) | S10–15, S21, S25–28 | Standardize `<body>` to `bg-surface-container-lowest` (`#0c0e13`) |
| `pt-20` vs `pt-16` main padding | S16 | Standardize `<main>` top offset to `pt-16` under `h-16` header |
| Inconsistent sidebar item counts (13 vs 14 vs 15) | S27, S28 vs S4–S26 | Adopt one unified sidebar covering all 18 modules |
| Merged Notifications & Settings | S22 | Split Notification Center (`/notifications`) from Settings (`/settings`) |
| Hidden vs visible scrollbars | S1–15, S18–28 vs S16–17 | Standardize subtle `6px` dark scrollbar globally |

---

## 9. Complete 81-Screen Catalog (All 18 Modules)

> Every view below includes its Screen ID, Title, Route, Type, Parent Page, Purpose, Functionality, and Workflow/Tab/Dialog mappings (including reconciled `CF-001`–`CF-153` coverage).

### Module 1: Auth & Account (3)
1. **SCR-01 — Creator Studio Login** (`/login`) · *Main Page* · Parent: None · *Purpose:* Authenticate creators. · *Functionality:* Email/password form, visibility toggle, rate-limit alerts, redirect to `/dashboard`. (`Existing` · `CF-001`)
2. **SCR-02 — Creator Studio Register** (`/register`) · *Subpage* · Parent: `SCR-01` · *Purpose:* Create personal account. · *Functionality:* Name/email/password form, Zod validation, password strength meter. (`Existing` · `CF-002`)
3. **SCR-03 — Forgot & Reset Password** (`/forgot-password`) · *Workflow* · Parent: `SCR-01` · *Purpose:* OTP password recovery. · *Steps:* Request OTP (`CF-003`) → Verify OTP (`CF-004`) → Set new password (`CF-005`). (`Existing`)

### Module 2: Dashboard & Workspaces (4)
4. **SCR-04 — Creator Studio Dashboard** (`/dashboard`) · *Main Page* · Parent: None · *Purpose:* Operational command center. · *Functionality:* Asymmetric creation launcher, workspace switcher, recent projects, active jobs, upcoming schedule, earnings/budget summary, system health widget. (`Needs Redesign` · `CF-008`)
5. **SCR-05 — Workspaces Directory** (`/workspaces`) · *Main Page* · Parent: `SCR-04` · *Purpose:* List & switch brand workspaces. · *Functionality:* Workspace cards (Gaming, Fashion, Beauty, AI Viral, Affiliate), quick-create dialog, archive/restore. (`Missing` · `CF-011`, `CF-012`)
6. **SCR-06 — Workspace Detail & Create/Edit** (`/workspaces/[workspaceId]`) · *Detail/Form* · Parent: `SCR-05` · *Purpose:* Configure workspace & ownership. · *Tabs:* Overview (`CF-013`), Social Accounts (`CF-015`), Brand Kit (`SCR-07`). (`Missing`)
7. **SCR-07 — Workspace Brand Kit & Defaults** (`/workspaces/[workspaceId]/brand`) · *Subpage* · Parent: `SCR-06` · *Purpose:* Brand assets & defaults. · *Functionality:* Logo/watermark upload, brand colors, default caption & 9:16 presets. (`Missing` · `CF-014`)

### Module 3: Projects & Workspaces (7)
8. **SCR-08 — Projects Directory** (`/projects`) · *Main Page* · Parent: `SCR-04` · *Purpose:* Filter projects by type & lifecycle. · *Tabs:* Active, Archived (`CF-021`); filters for `CLIPPING`, `UGC`, `AI_VIDEO`, `REFERENCE_VIDEO`, `VIDEO_EDITING`. (`Needs Redesign` · `CF-016`)
9. **SCR-09 — Create New Project** (`/projects/new`) · *Subpage* · Parent: `SCR-08` · *Purpose:* Launch project in chosen studio. · *Functionality:* Workspace selector, 5 studio types, studio-specific config. (`Needs Redesign` · `CF-017`)
10. **SCR-10 — Project Overview** (`/projects/[id]`) · *Detail Hub* · Parent: `SCR-08` · *Purpose:* Single-project hub. · *Tabs:* Overview (`CF-018`), Planning (`SCR-11`), Tasks (`SCR-12`), Storyboard (`SCR-29`), Drafts (`SCR-13`), Activity (`SCR-14`), Settings (`CF-020`). (`Needs Redesign`)
11. **SCR-11 — Content Planning** (`/projects/[id]/planning`) · *Subpage* · Parent: `SCR-10` · *Purpose:* Plan hooks & deliverables. · *Functionality:* Content brief table, platform targets, inline editing. (`Existing`)
12. **SCR-12 — Project Tasks & Checklist** (`/projects/[id]/tasks`) · *Subpage* · Parent: `SCR-10` · *Purpose:* Track production tasks. · *Functionality:* Checkboxes, subtasks, priority filters, progress bar. (`Existing`)
13. **SCR-13 — Drafts & Revisions** (`/projects/[id]/drafts`) · *Subpage* · Parent: `SCR-10` · *Purpose:* Manage draft iterations. · *Functionality:* Version list, revision notes, approve/restore actions. (`Existing`)
14. **SCR-14 — Project Activity & Archive History** (`/projects/[id]/activity`) · *Subpage* · Parent: `SCR-10` · *Purpose:* Audit project history. · *Functionality:* Chronological event log, event-type filters, restore archived state. (`Missing` · `CF-019`)

### Module 4: Media Storage & Assets (5)
15. **SCR-15 — Asset Library** (`/assets`) · *Main Page* · Parent: `SCR-04` · *Purpose:* Browse video, image & audio assets. · *Functionality:* Type/workspace/project filters, grid/list toggle, disk bar, delete-in-use protection. (`Needs Redesign` · `CF-022`)
16. **SCR-16 — Asset Details & Preview** (`/assets/[id]`) · *Detail View* · Parent: `SCR-15` · *Purpose:* Stream & inspect asset. · *Tabs:* Preview & Metadata (`CF-024`, `CF-030`), Transcript (`CF-032`), Quick Process (`CF-031`). (`Needs Redesign`)
17. **SCR-17 — Upload & Add Assets** (`/assets/upload`) · *Subpage* · Parent: `SCR-15` · *Purpose:* Upload or import media. · *Functionality:* Multipart dropzone, size/type validation, progress bars, validated URL import. (`Existing` · `CF-023`)
18. **SCR-18 — Storage & Disk Space Monitor** (`/assets/storage`) · *Subpage* · Parent: `SCR-15` · *Purpose:* Monitor local disk usage. · *Functionality:* Category breakdown, orphan scan, temp cleanup dialog. (`Missing` · `CF-025`)
19. **SCR-19 — Media Backup & Restoration** (`/assets/backups`) · *Subpage* · Parent: `SCR-18` · *Purpose:* Backup & safe restoration. · *Functionality:* Backup schedule/history, integrity check, restore confirmation dialog. (`Missing` · `CF-026`)

### Module 5: Background Jobs & Operations (4)
20. **SCR-20 — Background Jobs Queue** (`/jobs`) · *Main Page* · Parent: `SCR-04` · *Purpose:* Monitor persistent jobs. · *Tabs:* Active Queue (`CF-027`), Scheduled Jobs, Worker Diagnostics (`CF-029`, `CF-010`). (`Missing`)
21. **SCR-21 — Job Details & Execution Logs** (`/jobs/[jobId]`) · *Detail View* · Parent: `SCR-20` · *Purpose:* Inspect job execution. · *Functionality:* Parent-child tree, dependencies, worker lease, logs, retry/cancel. (`Missing` · `CF-028`)
22. **SCR-22 — Notification Center** (`/notifications`) · *Main Page* · Parent: `SCR-04` · *Purpose:* Centralized alerts inbox. · *Functionality:* Unread/All tabs, mark read, deep links to jobs/campaigns/budgets. (`Missing` · `CF-009`)
23. **SCR-23 — Account, Security & Studio Settings** (`/settings`) · *Main Page* · Parent: `SCR-04` · *Purpose:* Account & local diagnostics. · *Tabs:* Profile & Security (`CF-149`), Notifications, Engines & Providers (`CF-043`, `CF-116`, `CF-150`), Local Diagnostics (`CF-151`), Export Defaults. (`Needs Redesign` · `CF-148`)

### Module 6: Clipping Studio — Phase 06 (5)
24. **SCR-24 — Clipping Studio: Source Setup & Metadata** (`/studio/clipping/[projectId]`) · *Step 1* · Parent: `SCR-10` · *Purpose:* Ingest & validate source video. · *Functionality:* Asset picker/upload, FFprobe metadata, trigger Whisper transcription. (`Missing` · `CF-034`)
25. **SCR-25 — Clipping Studio: Transcription & Transcript** (`/studio/clipping/[projectId]/transcript`) · *Step 2* · Parent: `SCR-24` · *Purpose:* Review timestamped transcript. · *Functionality:* Synced player + searchable transcript, inline edits, SRT/VTT download. (`Missing` · `CF-032`, `CF-035`)
26. **SCR-26 — Clipping Studio: Moment Selection** (`/studio/clipping/[projectId]/moments`) · *Step 3* · Parent: `SCR-24` · *Purpose:* Select viral clips. · *Functionality:* Manual in/out range picker, AI moment detection (cost-gated), timestamp validation, bulk extract. (`Missing` · `CF-036`)
27. **SCR-27 — Clipping Studio: Vertical Styling & Branding** (`/studio/clipping/[projectId]/style`) · *Step 4* · Parent: `SCR-24` · *Purpose:* Style 9:16 clips & metadata. · *Tabs:* Clip Batch (`CF-037`), Crop/Captions/Branding (`CF-038`), Titles/Hooks/SEO/Covers (`CF-039`). (`Missing`)
28. **SCR-28 — Clipping Studio: Clip Review & Bulk Export** (`/studio/clipping/[projectId]/review`) · *Step 5* · Parent: `SCR-24` · *Purpose:* QA & bulk export. · *Functionality:* Per-clip playback review (`CF-040`), approve/revise, bulk HD export (`CF-041`). (`Missing`)

### Module 7: Storyboard Engine — Phase 08 (4)
29. **SCR-29 — Storyboard Editor** (`/projects/[id]/storyboard`) · *Main Subpage* · Parent: `SCR-10` · *Purpose:* Scene-based timeline. · *Tabs:* Setup (`CF-050`), Scene Editor (`CF-051`), Pre-Render Review (`CF-056`). (`Missing`)
30. **SCR-30 — Scene Detail & Asset Assignment** (`/projects/[id]/storyboard/scenes/[sceneId]`) · *Detail View* · Parent: `SCR-29` · *Purpose:* Edit single scene. · *Functionality:* Duration, prompt, camera direction, asset picker, approve/regenerate. (`Missing` · `CF-052`)
31. **SCR-31 — Character & Product Consistency Profiles** (`/projects/[id]/storyboard/profiles`) · *Subpage* · Parent: `SCR-29` · *Purpose:* Visual consistency sheets. · *Tabs:* Character Profiles (`CF-053`), Product Profiles (`CF-054`). (`Missing`)
32. **SCR-32 — Storyboard Version History** (`/projects/[id]/storyboard/versions`) · *Subpage* · Parent: `SCR-29` · *Purpose:* Track storyboard versions. · *Functionality:* Version list, scene diff, restore version. (`Missing` · `CF-055`)

### Module 8: UGC Studio — Phase 09 (5)
33. **SCR-33 — UGC Studio: Product Brief & Image Upload** (`/studio/ugc/[projectId]`) · *Step 1* · Parent: `SCR-10` · *Purpose:* Product brief & AI analysis. · *Tabs:* Product Brief (`CF-058`), Product Analysis & Audience (`CF-059`). (`Missing`)
34. **SCR-34 — UGC Studio: Concept & Script Generator** (`/studio/ugc/[projectId]/script`) · *Step 2* · Parent: `SCR-33` · *Purpose:* Ad concepts & UGC script. · *Tabs:* Ad Concepts (`CF-060`), UGC Script (`CF-061`), Consistency Link (`CF-062`). (`Missing`)
35. **SCR-35 — UGC Studio: Scene Prompts & Flow/Firefly Import** (`/studio/ugc/[projectId]/generate`) · *Step 3* · Parent: `SCR-33` · *Purpose:* Produce scene media. · *Functionality:* Scene prompts for Google Flow & Adobe Firefly, manual import or approved API (`CF-063`). (`Missing`)
36. **SCR-36 — UGC Studio: Scene Review, Voiceover & Captions** (`/studio/ugc/[projectId]/review`) · *Step 4* · Parent: `SCR-33` · *Purpose:* Refine scenes & audio. · *Tabs:* Scene Review (`CF-064`), Voiceover & Captions (`CF-065`). (`Missing`)
37. **SCR-37 — UGC Studio: Final Assembly & Export** (`/studio/ugc/[projectId]/export`) · *Step 5* · Parent: `SCR-33` · *Purpose:* Assemble 30s UGC ad. · *Functionality:* Timeline preview, editor handoff, final UGC export (`CF-066`). (`Missing`)

### Module 9: AI Video Studio — Phase 10 (4)
38. **SCR-38 — AI Video Studio: Mode & Style Setup** (`/studio/ai-video/[projectId]`) · *Step 1* · Parent: `SCR-10` · *Purpose:* Configure AI video mode. · *Tabs:* Video Brief (`CF-068`: Text-to-Video, Image-to-Video, Faceless, Animated), Style & Duration (`CF-069`). (`Missing`)
39. **SCR-39 — AI Video Studio: Storyboard & Scene Generation** (`/studio/ai-video/[projectId]/scenes`) · *Step 2* · Parent: `SCR-38` · *Purpose:* Generate scene clips. · *Tabs:* Storyboard (`CF-070`), Scene Production (`CF-071` manual import / approved API). (`Missing`)
40. **SCR-40 — AI Video Studio: Transitions & Assembly** (`/studio/ai-video/[projectId]/assemble`) · *Step 3* · Parent: `SCR-38` · *Purpose:* Review & assemble sequence. · *Tabs:* Scene Review (`CF-072`), Transitions & Assembly (`CF-073`). (`Missing`)
41. **SCR-41 — AI Video Studio: Preview & Export** (`/studio/ai-video/[projectId]/export`) · *Step 4* · Parent: `SCR-38` · *Purpose:* Review & export. · *Functionality:* Full playback, export preset config, render trigger. (`Missing`)

### Module 10: Reference Studio — Phase 11 (4)
42. **SCR-42 — Reference Library** (`/reference-library`) · *Main Page* · Parent: `SCR-04` · *Purpose:* Curate reference inspirations. · *Functionality:* Reference cards, niche/hook filters, preview modal, start Reference Project. (`Existing` · `CF-074`)
43. **SCR-43 — Reference Studio: Media Upload & Extraction** (`/studio/reference/[projectId]`) · *Step 1* · Parent: `SCR-10` · *Purpose:* Extract reference media. · *Functionality:* Reference upload, FFprobe metadata, representative frames, audio & transcript. (`Missing` · `CF-075`)
44. **SCR-44 — Reference Studio: Style & Pacing Breakdown** (`/studio/reference/[projectId]/analysis`) · *Step 2* · Parent: `SCR-43` · *Purpose:* Analyze production craft. · *Functionality:* Visual style, pacing/transitions, hooks, camera movements, caption breakdown. (`Missing` · `CF-076`)
45. **SCR-45 — Reference Studio: Original Concept & Remix** (`/studio/reference/[projectId]/remix`) · *Step 3* · Parent: `SCR-43` · *Purpose:* Create original remix. · *Tabs:* Original Concept (`CF-077`), Original Storyboard (`CF-078`), Production Handoff (`CF-079`). (`Missing`)

### Module 11: Native Video Editor, Audio & Motion — Phase 12 & 13 (5)
46. **SCR-46 — Native Video Editor** (`/editor/[projectId]`) · *Main Studio* · Parent: `SCR-10` · *Purpose:* Non-destructive video editing. · *Functionality:* Media bin, letterboxed preview, inspector dock, bottom multi-track timeline (`CF-080`), undo/redo, autosave. (`Missing`)
47. **SCR-47 — Editor Timeline Versions** (`/editor/[projectId]/versions`) · *Subpage* · Parent: `SCR-46` · *Purpose:* Timeline snapshot history. · *Functionality:* Browse autosaved/manual snapshots, restore edit state (`CF-081`). (`Missing`)
48. **SCR-48 — Audio Library & Voiceover Studio** (`/audio`) · *Main Page* · Parent: `SCR-04` · *Purpose:* Audio & voiceover production. · *Tabs:* Audio Library (`CF-082`), Voiceover Studio (`CF-083`), Audio Mixer (`CF-084`). (`Missing`)
49. **SCR-49 — Motion Graphics & Remotion Studio** (`/motion`) · *Main Page* · Parent: `SCR-04` · *Purpose:* Remotion motion compositions. · *Tabs:* Motion Library (`CF-085`), Composition Builder (`CF-086`). (`Missing`)
50. **SCR-50 — Editing Toolkit** (`/toolkit`) · *Main Page (Preserved)* · Parent: `SCR-04` · *Purpose:* Quick-access creator utilities. · *Functionality:* LUTs, caption presets, aspect helpers, keyboard shortcuts. (`Existing`)

### Module 12: Templates & Exports — Phase 14 (4)
51. **SCR-51 — Template Library** (`/templates`) · *Main Page* · Parent: `SCR-04` · *Purpose:* Browse reusable templates. · *Functionality:* Caption, clipping, UGC, storyboard, brand templates; preview & launch (`CF-087`). (`Missing`)
52. **SCR-52 — Template Editor & Versioning** (`/templates/[templateId]`) · *Detail/Form* · Parent: `SCR-51` · *Purpose:* Edit & version templates. · *Tabs:* Editor (`CF-088`), Version History (`CF-089`). (`Missing`)
53. **SCR-53 — Exports & Render Queue** (`/exports`) · *Main Page* · Parent: `SCR-04` · *Purpose:* Configure & monitor exports. · *Functionality:* Default 9:16 1080×1920 30fps H.264/AAC config (`CF-091` drawer), render queue (`CF-090`), bulk export. (`Missing`)
54. **SCR-54 — Export Package Review & Download** (`/exports/[exportId]`) · *Detail View* · Parent: `SCR-53` · *Purpose:* Validate & download exports. · *Functionality:* Video review (`CF-092`), quality validation, package download (`CF-093`). (`Missing`)

### Module 13: Campaign Discovery & Submissions — Phase 15 (7)
55. **SCR-55 — Campaign Explorer** (`/campaigns`) · *Main Page* · Parent: `SCR-04` · *Purpose:* Discover earning campaigns. · *Tabs:* All Campaigns (`CF-094`), AI Recommendations (`CF-099`). (`Existing`)
56. **SCR-56 — Campaign Details** (`/campaigns/[id]`) · *Detail View* · Parent: `SCR-55` · *Purpose:* Inspect campaign rules. · *Functionality:* Payout/CPM, eligibility, authorized sources, deadline, create project/submit CTAs (`CF-095`). (`Existing`)
57. **SCR-57 — Saved Campaigns** (`/campaigns/saved`) · *Subpage* · Parent: `SCR-55` · *Purpose:* Track bookmarked campaigns. · *Functionality:* Saved table, availability badges, quick project launch (`CF-096`). (`Existing`)
58. **SCR-58 — Add & Import Campaign** (`/campaigns/new`) · *Subpage* · Parent: `SCR-55` · *Purpose:* Add/import campaigns. · *Functionality:* Manual entry (`CF-097`) + SSRF-safe URL import. (`Existing`)
59. **SCR-59 — Campaign Updates & Source Status** (`/campaigns/sources`) · *Subpage* · Parent: `SCR-55` · *Purpose:* Monitor campaign syncs. · *Functionality:* Whop/Content Rewards health, last sync, manual sync (`CF-098`). (`Existing`)
60. **SCR-60 — Submissions Tracker** (`/submissions`) · *Main Page* · Parent: `SCR-55` · *Purpose:* Track clip submissions. · *Functionality:* Status filters, duplicate prevention, Create Submission modal (`CF-101`). (`Existing` · `CF-100`)
61. **SCR-61 — Submission Details & Performance** (`/submissions/[id]`) · *Detail View* · Parent: `SCR-60` · *Purpose:* Inspect submission ROI. · *Functionality:* Verified vs estimated payout, performance metrics, approval audit (`CF-102`). (`Existing`)

### Module 14: Trend Research, AI Intelligence & Affiliates — Phase 07, 16, 17 (6)
62. **SCR-62 — Trend Discovery** (`/trends`) · *Main Page* · Parent: `SCR-04` · *Purpose:* Discover content trends. · *Tabs:* Overview (`CF-103`), YouTube (`CF-104`), Instagram (`CF-105`), Google Trends (`CF-106`), Competitors (`CF-107`). (`Existing`)
63. **SCR-63 — Trend Details & Studio Launcher** (`/trends/[id]`) · *Detail View* · Parent: `SCR-62` · *Purpose:* Convert trends to projects. · *Tabs:* Historical Analysis (`CF-108`), Content Recommendations (`CF-109`), 1-click studio launch. (`Missing`)
64. **SCR-64 — AI Production Assistant** (`/ai-assistant`) · *Main Page* · Parent: `SCR-04` · *Purpose:* Centralized AI workspace. · *Tabs:* Assistant (`CF-042`), Manual AI Workflow (`CF-048`: copy prompt & import external result). (`Needs Redesign`)
65. **SCR-65 — AI Prompt Templates, Routing & History** (`/ai-assistant/prompts`) · *Subpage* · Parent: `SCR-64` · *Purpose:* Manage prompts & AI logs. · *Tabs:* Prompt Templates (`CF-044`/`CF-045`), Generation History & Detail Drawer (`CF-046`/`CF-047`). (`Missing`)
66. **SCR-66 — Affiliate Product Discovery** (`/affiliates`) · *Main Page* · Parent: `SCR-04` · *Purpose:* Discover affiliate products. · *Functionality:* Cuelinks & manual products (`CF-113` modal), Product Detail drawer (`CF-112`), launch UGC project. (`Missing` · `CF-110`, `CF-111`)
67. **SCR-67 — Affiliate Link Tracking & Conversions** (`/affiliates/tracking`) · *Subpage* · Parent: `SCR-66` · *Purpose:* Track affiliate revenue. · *Tabs:* Affiliate Links (`CF-114`), Conversions & Commissions (`CF-115`). (`Missing`)

### Module 15: Finance & Cost Management — Phase 18 (4)
68. **SCR-68 — Finance Overview & Net Profit** (`/finance`) · *Main Page* · Parent: `SCR-04` · *Purpose:* Track real profitability. · *Tabs:* Overview (`CF-117`), Verified Earnings (`CF-128`), Audit History (`CF-129`). (`Missing`)
69. **SCR-69 — Expenses & Subscriptions Ledger** (`/finance/expenses`) · *Subpage* · Parent: `SCR-68` · *Purpose:* Track costs & subscriptions. · *Tabs:* Transactions (`CF-118`, Detail Drawer `CF-119`, Expense Modal `CF-120`), Subscriptions (`CF-121`). (`Missing`)
70. **SCR-70 — AI Budgets & Provider Pricing** (`/finance/budgets`) · *Subpage* · Parent: `SCR-68` · *Purpose:* Enforce spending limits. · *Tabs:* Budgets (`CF-124`/`CF-125`), AI Usage & Credits (`CF-122`), Provider Pricing (`CF-123`). (`Missing`)
71. **SCR-71 — Paid Operation Approvals & Reconciliation** (`/finance/approvals`) · *Subpage* · Parent: `SCR-68` · *Purpose:* Approve & reconcile spend. · *Tabs:* Spending Approvals (`CF-126`), Cost Reconciliation (`CF-127`). (`Missing`)

### Module 16: Social Media & Publishing — Phase 19 & 20 (5)
72. **SCR-72 — Social Accounts & Channels** (`/social-accounts`) · *Main Page* · Parent: `SCR-04` · *Purpose:* Connect YouTube & Instagram. · *Functionality:* Account cards, token health, OAuth Connect modal (`CF-131`), disconnect dialog. (`Missing` · `CF-130`)
73. **SCR-73 — Social Account Settings & Permissions** (`/social-accounts/[accountId]`) · *Detail View* · Parent: `SCR-72` · *Purpose:* Validate scopes & defaults. · *Tabs:* Permissions & Health (`CF-132`), Content Settings (`CF-133`). (`Missing`)
74. **SCR-74 — Publishing Calendar & Deadlines** (`/calendar`) · *Main Page* · Parent: `SCR-04` · *Purpose:* Unified schedule & deadlines. · *Tabs:* Calendar (`CF-138`), Publishing Overview (`CF-134`). (`Needs Redesign`)
75. **SCR-75 — Publish & Schedule Composer** (`/publish/new`) · *Workflow Page* · Parent: `SCR-74` · *Purpose:* Publish/schedule exports. · *Steps:* Setup (`CF-135`) → Preview (`CF-136`) → Schedule & Approval (`CF-137`) + Manual Fallback (`CF-140`). (`Missing`)
76. **SCR-76 — Publication History, Queue & Retries** (`/publish/history`) · *Subpage* · Parent: `SCR-74` · *Purpose:* Track publishing jobs. · *Functionality:* Queue & history table (`CF-141`), Publication Detail drawer (`CF-139`), safe retry. (`Missing`)

### Module 17: Analytics & Recommendations — Phase 21 (3)
77. **SCR-77 — Content Performance Dashboard** (`/analytics`) · *Main Page* · Parent: `SCR-04` · *Purpose:* Measure content performance. · *Functionality:* YouTube & Instagram KPIs, video stats table, Post Analytics drawer (`CF-143`), sync status. (`Missing` · `CF-142`)
78. **SCR-78 — Workspace & Project Comparison** (`/analytics/compare`) · *Subpage* · Parent: `SCR-77` · *Purpose:* Compare workspace/project ROI. · *Tabs:* Workspace Comparison (`CF-144`), Project Comparison (`CF-145`). (`Missing`)
79. **SCR-79 — AI Performance Insights & Recommendations** (`/analytics/recommendations`) · *Subpage* · Parent: `SCR-77` · *Purpose:* Data-driven content advice. · *Tabs:* Active Recommendations (`CF-146`), Recommendation History (`CF-147`). (`Missing`)

### Module 18: Learning Hub — Preserved (2)
80. **SCR-80 — Learning Hub** (`/learning`) · *Main Page (Preserved)* · Parent: `SCR-04` · *Purpose:* Creator education hub. · *Functionality:* Learning tracks, course cards, progress bars, category filters. (`Existing`)
81. **SCR-81 — Lesson Details & Learning Path** (`/learning/[id]`) · *Detail View (Preserved)* · Parent: `SCR-80` · *Purpose:* Structured lesson viewer. · *Functionality:* Lesson content, path sidebar, completion toggle, related tool links. (`Existing`)
