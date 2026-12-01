# Clipflow Creator Studio — Final Design Audit (`FINAL_DESIGN_AUDIT.md`)

**Audit Date:** 2026-11-30  
**Stitch Project:** `projects/7193177268084455593`  
**Design System Reference:** [DESIGN.md](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/DESIGN.md) (**Studio Obsidian**, `assets/2fe3273bd7cf42dca6c8ce0d826f87f9`)  
**Screen Inventory Reference:** [SCREEN_INVENTORY.md](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/SCREEN_INVENTORY.md) (**81** standalone screens across **18** modules)  
**Audit Mode:** Read-only (no screens deleted, redesigned, or generated; no application source code modified)

---

## 1. Executive Summary

| Metric | Count | Status |
|---|---:|---|
| **Required Inventory Screens (`SCR-01`–`SCR-81`)** | **81** | **81 / 81 Present (0 Missing)** |
| **Total Screen Objects in Stitch Project** | **104** | Includes 23 non-canonical objects |
| **Canonical Screens** | **81** | Mapped 1:1 to `SCR-01`–`SCR-81` |
| **Outdated Pre-Redesign Screens** | **9** | Superseded by redesigned screens; safe to archive/delete |
| **Duplicate Screens (Timeout Retries)** | **14** | Redundant copies from MCP timeout retries; safe to delete |

### Overall Verdict
All **81 standalone screens** required by `SCREEN_INVENTORY.md` and `DESIGN.md` exist in Stitch project `7193177268084455593`. However, a detailed audit against `DESIGN.md` reveals **four systemic consistency gaps** across generation cohorts:

1. **Legacy 13-Item Sidebar & Missing `tabular-nums` on 16 Original `Existing` Screens:** Screens preserved from the initial 28-screen build (`SCR-11`–`13`, `SCR-17`, `SCR-42`, `SCR-50`, `SCR-55`–`62`, `SCR-80`–`81`) still use the pre-expansion 13-item sidebar, omit `tabular-nums`, and in sampled cases (`SCR-80`) contain forbidden UI emojis and an incorrect breadcrumb (`Dashboard / Editing Toolkit`).
2. **Pre-Lock 18-Item Sidebar on Early Redesigned Screens (`SCR-04`, `SCR-15`, etc.):** Early Studio Obsidian redesigns retained the old 18-item sidebar labels (`Hook & Caption Gen`, `Earnings & Invoices`, `Native Video Editor GPU`) instead of the finalized 5-group, 19-item `DESIGN.md` Section 4 navigation (`Workspaces`, `Audio & Voiceover`, `Motion & Toolkit`, `Templates & Exports`, `Affiliates`, `Social Accounts`, `Analytics`, `Finance & Budgets`, `Background Jobs`).
3. **Sidebar Item Count & Brand Label Drift Across Newly Generated Cohorts:** Mid-batch screens (`SCR-24`, `SCR-46`, `SCR-68`) include extra top-level links (`20–22` items) and vary the sidebar brand header (`Clipflow Creator Studio` vs `Clipflow Studio OS` vs `Clipflow Studio`), whereas late-batch screens (`SCR-75`, `SCR-77`) match the exact 19-item / 5-group structure.
4. **Minor Per-Screen Content & Semantic Defects:** Sampled inspections identified a forbidden emoji (`💀`) in `SCR-75`, an out-of-scope `TikTok` filter/sync label in `SCR-77` (spec is YouTube & Instagram only), missing semantic `<h1>` tags in `SCR-24`, `SCR-46`, and `SCR-77`, and non-standard `>2560px` capture widths on 6 screens (`SCR-11`, `SCR-59`, `SCR-60`, `SCR-76`, `SCR-77`, `SCR-80`).

---

## 2. Audit Findings by Dimension

### 2.1 Studio Obsidian Theme & Color Tokens
- **Verified Compliant (Sampled):** `SCR-01`, `SCR-04`, `SCR-15`, `SCR-24`, `SCR-55`, `SCR-68`, `SCR-75`, `SCR-77`, `SCR-80` all use `#0c0e13` (`bg-surface-container-lowest`), `#111318` (`bg-surface`), `#d0bcff` (`primary`), and avoid `#000000` pure black and retired `obsidian-*` custom namespaces.
- **Minor Drift Found:**
  - `SCR-46` (`2e1a7f963883422890b61738c9bc9e57`) sets `bg-surface` (`#111318`) on `<body>` instead of `bg-surface-container-lowest` (`#0c0e13`).
  - `SCR-55` (`a61a5ca7c96a4ead8ca87fa367ebaa15`) sets `bg-surface-container-lowest` (`#0c0e13`) on `<aside>` instead of `bg-surface-container-low` (`#1a1b21`), and uses `shadow-[0_1px_8px_rgba(0,0,0,0.04)]` on `<aside>`/`<header>`.

### 2.2 Typography & Iconography
- **Fonts:** All 10 sampled screens load `Plus Jakarta Sans` and `Inter` with zero `JetBrains Mono` drift.
- **`tabular-nums`:** Present on all redesigned and newly generated screens (`SCR-04`, `SCR-15`, `SCR-24`, `SCR-46`, `SCR-68`, `SCR-75`, `SCR-77`), but **missing** on original `Existing` screens (`SCR-55`, `SCR-80`).
- **Semantic `<h1>`:** Missing on `SCR-24`, `SCR-46`, and `SCR-77` (page titles rendered in non-`<h1>` elements).

### 2.3 Sidebar & Header Consistency
Per `DESIGN.md` Section 4:
- Auth screens (`SCR-01`–`SCR-03`) correctly omit the app sidebar and use a centered distraction-free layout.
- Authenticated screens (`SCR-04`–`SCR-81`) must use `w-60` (`240px`) `<aside>`, `Clipflow Studio` brand with `movie_edit` icon, `h-16` (`64px`) `fixed top-0 left-60 right-0` `<header>`, and the **19-item / 5-group** canonical navigation:
  1. **Core:** `Dashboard`, `Workspaces`, `Projects`
  2. **Production & Studios:** `Asset Library`, `Audio & Voiceover`, `Motion & Toolkit`, `Templates & Exports`, `Reference Library`
  3. **AI & Growth:** `AI Assistant`, `Trend Discovery`, `Campaigns`, `Affiliates`
  4. **Distribution & Business:** `Calendar & Publish`, `Social Accounts`, `Analytics`, `Finance & Budgets`
  5. **System & Learning:** `Background Jobs`, `Learning Hub`, `Settings`

**Observed Cohorts:**
- **19-item Canonical Nav (`SCR-75`, `SCR-77`, and late-batch screens):** Exact 5-group, 19-link match. Brand header reads `Clipflow Studio OS` (should be `Clipflow Studio`).
- **20–22-item Expanded Nav (`SCR-24`, `SCR-46`, `SCR-68`):** Adds `Storage & Backups`, `Native Video Editor`, and/or `Clipping Studio` as extra top-level sidebar items.
- **18-item Early Redesigned Nav (`SCR-04`, `SCR-15`):** Uses pre-`DESIGN.md`-lock labels (`Hook & Caption Gen`, `Earnings & Invoices`, `Account Settings`); `SCR-04` `<header>` uses `sticky top-0 right-0` and `border-white/5` instead of `fixed top-0 left-60 right-0` and `border-outline-variant/40`.
- **13-item Legacy Nav (16 original `Existing` screens):** Missing 8+ new modules (`Workspaces`, `Audio & Voiceover`, `Motion & Toolkit`, `Templates & Exports`, `AI Assistant`, `Trend Discovery`, `Affiliates`, `Social Accounts`, `Analytics`, `Finance & Budgets`, `Background Jobs`).

### 2.4 Page Titles, Breadcrumbs & Parent-Child Relationships
- All 81 canonical screens match their intended route/module role in `SCREEN_INVENTORY.md`.
- **Breadcrumb Defect (`SCR-80`):** Learning Hub (`f897e533cbbe4e889ed892cfdb677d24`) displays `Dashboard / Editing Toolkit` in its header breadcrumb instead of `Dashboard / Learning Hub`.
- **Title Suffixes:** Redesigned/new screens append `(Redesigned)` or `(Studio Obsidian)` in Stitch metadata titles; this is benign in Stitch but should be stripped in Next.js `<title>` metadata.

### 2.5 Anti-Patterns & Scope Compliance
- **Emojis Found:**
  - `SCR-80` (`f897e533cbbe4e889ed892cfdb677d24`): Contains 5+ UI emojis (`✨`, `🚀`, `✂`, `🎬`, `💬`) — violates `DESIGN.md` Section 7.
  - `SCR-75` (`af30262c2a124a658214498bca1cd4b7`): Contains 1 emoji (`💀`) in sample video title/caption — violates `DESIGN.md` Section 7.
- **Platform Scope Leak (`SCR-77`):** Includes `TikTok` filter pill and sync text (`Synced with YouTube, TikTok & Instagram Analytics`), whereas `DESIGN.md` / `SCREEN_INVENTORY.md` restrict social publishing and analytics to **YouTube & Instagram**.
- **Viewport Capture Widths:** 75 canonical screens are `2560px` wide; 6 screens (`SCR-11`, `SCR-59`, `SCR-60`, `SCR-76`, `SCR-77`, `SCR-80`) were captured at `3520px–3712px` width.

---

## 3. Complete 81-Screen Audit Table (`SCR-01`–`SCR-81`)

> **Status Legend:**  
> - `PASS` — Matches `DESIGN.md` & `SCREEN_INVENTORY.md` (auth layout or Studio Obsidian shell + required features).  
> - `PASS (Minor)` — Matches Studio Obsidian & features; minor drift (e.g., sidebar brand `Clipflow Studio OS`, extra 1–3 sidebar items, missing `<h1>`, `3712px` width, or single sample emoji).  
> - `NEEDS_SYNC` — Original `Existing` or early-redesign screen using legacy 13-item or 18-item sidebar, missing `tabular-nums`, or containing legacy header/breadcrumb/emoji issues.

| Inv ID | Screen Title | Route | Parent | Canonical Stitch ID | Size | Status | Audit Findings & Fix |
|---|---|---|---|---|---|---|---|
| SCR-01 | Login | `/login` | None | `fe65dff7cf79430495713e450ac2a356` | 2560x2048 | `PASS` | Auth layout verified: no sidebar, `#0c0e13`, `#d0bcff`, Plus Jakarta Sans + Inter, no emojis. |
| SCR-02 | Register | `/register` | SCR-01 | `50c1d58ae74e4f668002cf158a287ca7` | 2560x2052 | `PASS` | Auth layout; matches SCR-01 cohort. |
| SCR-03 | Forgot & Reset Password | `/forgot-password` | SCR-01 | `988b733da9314e16ae71934b89fd677a` | 2560x2048 | `PASS` | 2-step OTP auth layout; matches SCR-01 cohort. |
| SCR-04 | Dashboard | `/dashboard` | None | `2fa1b5460730489f8f9284c358b0fcd0` | 2560x3842 | `NEEDS_SYNC` | Uses old 18-item sidebar & `sticky` header with `border-white/5`. Update to 19-item canonical nav + `fixed left-60` header. |
| SCR-05 | Workspaces Directory | `/workspaces` | SCR-04 | `be5e9cf21ac34727a8a397544fa7dd73` | 2560x2650 | `PASS (Minor)` | Studio Obsidian; verify 19-item canonical nav alignment during implementation. |
| SCR-06 | Workspace Detail & Edit | `/workspaces/[id]` | SCR-05 | `07987a385efa42dbbefbccb8d3abaf71` | 2560x3808 | `PASS (Minor)` | Studio Obsidian; includes Overview, Projects, Brand Kit tabs. |
| SCR-07 | Workspace Brand Kit | `/workspaces/[id]/brand` | SCR-06 | `637d57da86044e13a1589c1d0803d98d` | 2560x4772 | `PASS (Minor)` | Studio Obsidian; logo/watermark, colors, 9:16 & caption defaults. |
| SCR-08 | Projects Directory | `/projects` | SCR-04 | `091ace0e1ab94406876dae6b15371bfa` | 2560x3010 | `NEEDS_SYNC` | Early Studio Obsidian redesign cohort; sync sidebar to 19-item canonical nav. |
| SCR-09 | Create New Project | `/projects/new` | SCR-08 | `9f17d252553a4d68934b52bc16319dc3` | 2560x5824 | `NEEDS_SYNC` | Early Studio Obsidian redesign cohort; sync sidebar to 19-item canonical nav. |
| SCR-10 | Project Overview | `/projects/[id]` | SCR-08 | `b858de12944540aab233bee9fe991520` | 2560x5680 | `NEEDS_SYNC` | Early Studio Obsidian redesign cohort; sync sidebar to 19-item canonical nav. |
| SCR-11 | Content Planning | `/projects/[id]/planning` | SCR-10 | `ed9b29f831b54f29912d44419e8fc3dc` | 3584x2376 | `NEEDS_SYNC` | Original `Existing` cohort: legacy 13-item sidebar, missing `tabular-nums`, `3584px` width. |
| SCR-12 | Project Tasks & Checklist | `/projects/[id]/tasks` | SCR-10 | `7e76e526abc149bdb4e0652be8774811` | 2560x4476 | `NEEDS_SYNC` | Original `Existing` cohort: legacy 13-item sidebar, missing `tabular-nums`. |
| SCR-13 | Drafts & Revisions | `/projects/[id]/drafts` | SCR-10 | `5af561465eba4d708ff41c96c964c347` | 2560x3522 | `NEEDS_SYNC` | Original `Existing` cohort: legacy 13-item sidebar, missing `tabular-nums`. |
| SCR-14 | Project Activity & Archive History | `/projects/[id]/activity` | SCR-10 | `18aa2cda60964188bdbc881d9e99541d` | 2560x3854 | `PASS (Minor)` | Studio Obsidian; timeline & event filters present. |
| SCR-15 | Asset Library | `/assets` | SCR-04 | `04820950c8b749729310b7f58cd41221` | 2560x2148 | `NEEDS_SYNC` | Tokens/header/w-60 fixed, but still uses old 18-item sidebar (`Hook & Caption Gen`, etc.). |
| SCR-16 | Asset Details & Preview | `/assets/[id]` | SCR-15 | `066559a0ee114779b59fadc683f29987` | 2560x4058 | `NEEDS_SYNC` | Tokens/w-60 fixed, but early redesign cohort uses old 18-item sidebar. |
| SCR-17 | Upload & Add Assets | `/assets/upload` | SCR-15 | `d1e1082c5978427da6150e73ef51c034` | 2560x3384 | `NEEDS_SYNC` | Original `Existing` cohort: legacy 13-item sidebar, missing `tabular-nums`. |
| SCR-18 | Storage & Disk Space Monitor | `/assets/storage` | SCR-15 | `ad193c95e04940249348508134a42250` | 2560x3586 | `PASS (Minor)` | Studio Obsidian; disk breakdown, orphan scan, cleanup. |
| SCR-19 | Media Backup & Restoration | `/assets/backups` | SCR-18 | `2a20ac4cfb38493c8ffac1b278117038` | 2560x2956 | `PASS (Minor)` | Studio Obsidian; backup history, integrity check, restore. |
| SCR-20 | Background Jobs Queue | `/jobs` | SCR-04 | `8dc01a6ca5534e928eb2810fc1169975` | 2560x3276 | `PASS (Minor)` | Studio Obsidian; Active Queue, Scheduled, Worker Diagnostics tabs. |
| SCR-21 | Job Details & Execution Logs | `/jobs/[jobId]` | SCR-20 | `5ae2b7d851c3406887c8c2d9057f839b` | 2560x3632 | `PASS (Minor)` | Studio Obsidian; parent-child tree, worker lease, logs. |
| SCR-22 | Notification Center | `/notifications` | SCR-04 | `9149b068a34a400395fe97bb8481d466` | 2560x2870 | `PASS (Minor)` | Split from old S22; Unread/All tabs & deep links. |
| SCR-23 | Account, Security & Settings | `/settings` | SCR-04 | `50bb68139553408b8dd6e86a796115d1` | 2560x4746 | `NEEDS_SYNC` | Split from old S22; sync sidebar to 19-item canonical nav. |
| SCR-24 | Clipping Studio: Source Setup | `/studio/clipping/[id]` | SCR-10 | `361923054fd347cb8ff72c4825d6fa6e` | 2560x2048 | `PASS (Minor)` | Verified HTML: 20-item sidebar (+`Storage & Backups`), missing `<h1>`, `tabular-nums` OK. |
| SCR-25 | Clipping Studio: Transcript | `/studio/clipping/[id]/transcript` | SCR-24 | `27017c369a8d4d3da373d528e5404ad3` | 2560x2160 | `PASS (Minor)` | Studio Obsidian; synced player + searchable transcript. |
| SCR-26 | Clipping Studio: Moment Selection | `/studio/clipping/[id]/moments` | SCR-24 | `6e74bc254f6440bebe35e986b3760a12` | 2560x2342 | `PASS (Minor)` | Studio Obsidian; manual/AI range picker, bulk extract. |
| SCR-27 | Clipping Studio: Style & Branding | `/studio/clipping/[id]/style` | SCR-24 | `a6a6baf62a3447b8af0380544f023651` | 2560x2156 | `PASS (Minor)` | Studio Obsidian; Clip Batch, Crop/Captions, SEO/Covers tabs. |
| SCR-28 | Clipping Studio: Review & Export | `/studio/clipping/[id]/review` | SCR-24 | `a63e5fb0d29c4f65b185ced9934e5f22` | 2560x4420 | `PASS (Minor)` | Studio Obsidian; QA playback + bulk HD export. |
| SCR-29 | Storyboard Editor | `/projects/[id]/storyboard` | SCR-10 | `e5757005a6bd4760a467a91badb35313` | 2560x6174 | `PASS (Minor)` | Studio Obsidian; Setup, Scene Editor, Pre-Render Review tabs. |
| SCR-30 | Scene Detail & Asset Assignment | `/projects/[id]/storyboard/scenes/[sid]` | SCR-29 | `7f137975cb1e496a896e9c5aefa98519` | 2560x3898 | `PASS (Minor)` | Studio Obsidian; prompt, camera, asset picker, approve/regen. |
| SCR-31 | Consistency Profiles | `/projects/[id]/storyboard/profiles` | SCR-29 | `1e10aae500d549c6a5b4e6f83a45ecc7` | 2560x3862 | `PASS (Minor)` | Studio Obsidian; Character & Product consistency tabs. |
| SCR-32 | Storyboard Version History | `/projects/[id]/storyboard/versions` | SCR-29 | `da99ec57c6094e49a1d7ba158cee6617` | 2560x4796 | `PASS (Minor)` | Studio Obsidian; version list, scene diff, restore. |
| SCR-33 | UGC Studio: Product Brief | `/studio/ugc/[id]` | SCR-10 | `b940ef2ced984adab96f01d1bb4804f8` | 2560x2048 | `PASS (Minor)` | Studio Obsidian; Product Brief & Analysis tabs. |
| SCR-34 | UGC Studio: Concept & Script | `/studio/ugc/[id]/script` | SCR-33 | `eb914bb96872442383ce05f240ab8216` | 2560x3086 | `PASS (Minor)` | Studio Obsidian; Ad Concepts, UGC Script, Consistency Link tabs. |
| SCR-35 | UGC Studio: Scene Prompts | `/studio/ugc/[id]/generate` | SCR-33 | `1b506fbc74ef493999594c8198ccdcc9` | 2560x4964 | `PASS (Minor)` | Studio Obsidian; Flow/Firefly prompts & manual/API import. |
| SCR-36 | UGC Studio: Scene Review & Audio | `/studio/ugc/[id]/review` | SCR-33 | `1aafd8e8a9fb4d3a86bbb1eb37f3bd37` | 2560x2674 | `PASS (Minor)` | Studio Obsidian; Scene Review, Voiceover & Captions tabs. |
| SCR-37 | UGC Studio: Assembly & Export | `/studio/ugc/[id]/export` | SCR-33 | `c75f8f08937646a9bdee03f8446a13db` | 2560x2972 | `PASS (Minor)` | Studio Obsidian; timeline preview, handoff, export. |
| SCR-38 | AI Video Studio: Mode & Style | `/studio/ai-video/[id]` | SCR-10 | `318a1651e8344c36a429e022c7a62d7b` | 2560x3224 | `PASS (Minor)` | Studio Obsidian; Video Brief & Style/Duration tabs. |
| SCR-39 | AI Video Studio: Storyboard & Scenes | `/studio/ai-video/[id]/scenes` | SCR-38 | `f674af7c299d4dd7b27cc1d63b9d3ef6` | 2560x2870 | `PASS (Minor)` | Studio Obsidian; Storyboard & Scene Production tabs. |
| SCR-40 | AI Video Studio: Transitions & Assembly | `/studio/ai-video/[id]/assemble` | SCR-38 | `3fa05f9fc1be4396a76f0bd6659859a0` | 2560x2936 | `PASS (Minor)` | Studio Obsidian; Scene Review & Transitions/Assembly tabs. |
| SCR-41 | AI Video Studio: Preview & Export | `/studio/ai-video/[id]/export` | SCR-38 | `7823c125bddf45de9389f558c893e978` | 2560x3600 | `PASS (Minor)` | Studio Obsidian; full playback & render trigger. |
| SCR-42 | Reference Library | `/reference-library` | SCR-04 | `fdefddeee30f4ef0a67c3893dbabdb3e` | 2560x4654 | `NEEDS_SYNC` | Original `Existing` cohort: legacy 13-item sidebar, missing `tabular-nums`. |
| SCR-43 | Reference Studio: Upload & Extraction | `/studio/reference/[id]` | SCR-10 | `a87bedaec80e415e8fd3222f38def301` | 2560x4318 | `PASS (Minor)` | Studio Obsidian; FFprobe, frames, audio & transcript extraction. |
| SCR-44 | Reference Studio: Style & Pacing | `/studio/reference/[id]/analysis` | SCR-43 | `da1582c9404f481fb2c8058a04681131` | 2560x3064 | `PASS (Minor)` | Studio Obsidian; visual style, pacing, hooks, camera breakdown. |
| SCR-45 | Reference Studio: Concept & Remix | `/studio/reference/[id]/remix` | SCR-43 | `75f6668bf5f349218c2ef188b7d3364a` | 2560x6402 | `PASS (Minor)` | Studio Obsidian; Original Concept, Storyboard, Handoff tabs. |
| SCR-46 | Native Video Editor | `/editor/[projectId]` | SCR-10 | `2e1a7f963883422890b61738c9bc9e57` | 2560x2048 | `PASS (Minor)` | Verified HTML: 20-item nav (+`Native Video Editor`), `<body>` uses `bg-surface` instead of `#0c0e13`, missing `<h1>`. |
| SCR-47 | Editor Timeline Versions | `/editor/[projectId]/versions` | SCR-46 | `f7b06b30ab36409aa0b7137fa280c2fa` | 2560x3922 | `PASS (Minor)` | Studio Obsidian; autosaved/manual snapshots & restore. |
| SCR-48 | Audio Library & Voiceover Studio | `/audio` | SCR-04 | `457db602f3a64b428d7ac3a3482fa727` | 2560x3262 | `PASS (Minor)` | Studio Obsidian; Audio Library, Voiceover Studio, Mixer tabs. |
| SCR-49 | Motion Graphics & Remotion Studio | `/motion` | SCR-04 | `305f9379a520438f8a9b1cac5c1da756` | 2560x2912 | `PASS (Minor)` | Studio Obsidian; Motion Library & Composition Builder tabs. |
| SCR-50 | Editing Toolkit | `/toolkit` | SCR-04 | `9e3406f549e242c2af3050edde7e7239` | 2560x5788 | `NEEDS_SYNC` | Original `Existing` cohort: legacy 13-item sidebar, missing `tabular-nums`. |
| SCR-51 | Template Library | `/templates` | SCR-04 | `ba838de6b868489ca98a8eb9eef33504` | 2560x2982 | `PASS (Minor)` | Studio Obsidian; template categories, preview & launch. |
| SCR-52 | Template Editor & Versioning | `/templates/[templateId]` | SCR-51 | `643173536e8649f095a2218d0127437a` | 2560x4240 | `PASS (Minor)` | Studio Obsidian; Editor & Version History tabs. |
| SCR-53 | Exports & Render Queue | `/exports` | SCR-04 | `e48b69568d9f440da410dd68268dccef` | 2560x3270 | `PASS (Minor)` | Studio Obsidian; 9:16 1080x1920 30fps config & render queue. |
| SCR-54 | Export Package Review & Download | `/exports/[exportId]` | SCR-53 | `a0122542bd1747d59bb170d82c213ea4` | 2560x4062 | `PASS (Minor)` | Studio Obsidian; 9:16 player, QA checklist, manifest downloads. |
| SCR-55 | Campaign Explorer | `/campaigns` | SCR-04 | `a61a5ca7c96a4ead8ca87fa367ebaa15` | 2560x4000 | `NEEDS_SYNC` | Verified HTML: legacy 13-item nav, `#0c0e13` on `<aside>` instead of `#1a1b21`, missing `tabular-nums`. |
| SCR-56 | Campaign Details | `/campaigns/[id]` | SCR-55 | `32ad112adb554a2f8766a65c9f3c5ff2` | 2560x4462 | `NEEDS_SYNC` | Original `Existing` cohort: legacy 13-item sidebar, missing `tabular-nums`. |
| SCR-57 | Saved Campaigns | `/campaigns/saved` | SCR-55 | `d26729394c15427294c0bb46c1aef6f0` | 2560x3310 | `NEEDS_SYNC` | Original `Existing` cohort: legacy 13-item sidebar, missing `tabular-nums`. |
| SCR-58 | Add & Import Campaign | `/campaigns/new` | SCR-55 | `ea6ead83993f48609d680fcd51f23920` | 2560x2836 | `NEEDS_SYNC` | Original `Existing` cohort: legacy 13-item sidebar, missing `tabular-nums`. |
| SCR-59 | Campaign Updates & Source Status | `/campaigns/sources` | SCR-55 | `a1a101cbe88541e6930799541a7c9ff8` | 3584x4292 | `NEEDS_SYNC` | Original `Existing` cohort: legacy 13-item sidebar, missing `tabular-nums`, `3584px` width. |
| SCR-60 | Submissions Tracker | `/submissions` | SCR-55 | `3964744f420b4d5db3c70ed9dbc2c043` | 3712x2628 | `NEEDS_SYNC` | Original `Existing` cohort: legacy 13-item sidebar, missing `tabular-nums`, `3712px` width. |
| SCR-61 | Submission Details & Performance | `/submissions/[id]` | SCR-60 | `e47b453118024d27bf65beebbac202c4` | 2560x5242 | `NEEDS_SYNC` | Original `Existing` cohort: legacy 13-item sidebar, missing `tabular-nums`. |
| SCR-62 | Trend Discovery | `/trends` | SCR-04 | `76603076aaa14619ac9b1c2f9439e2a4` | 2560x7290 | `NEEDS_SYNC` | Original `Existing` cohort: legacy 13-item sidebar, missing `tabular-nums`. |
| SCR-63 | Trend Details & Studio Launcher | `/trends/[id]` | SCR-62 | `e576f1206512410583617d675ac26efb` | 2560x4654 | `PASS (Minor)` | Studio Obsidian; Historical Analysis & Recommendations tabs. |
| SCR-64 | AI Production Assistant | `/ai-assistant` | SCR-04 | `2d5a565729af408aa02cc3269a575b34` | 2560x3494 | `NEEDS_SYNC` | Early Studio Obsidian redesign cohort; sync sidebar to 19-item canonical nav. |
| SCR-65 | AI Prompt Templates, Routing & History | `/ai-assistant/prompts` | SCR-64 | `1be2bb9cd00847e2811a5ec160008fdb` | 2560x3506 | `PASS (Minor)` | Studio Obsidian; Templates, Routing, Generation History tabs. |
| SCR-66 | Affiliate Product Discovery | `/affiliates` | SCR-04 | `5b7a30a427544018bc6647132cfe50f9` | 2560x2868 | `PASS (Minor)` | Studio Obsidian; Cuelinks/Manual filters, UGC launch action. |
| SCR-67 | Affiliate Link Tracking & Conversions | `/affiliates/tracking` | SCR-66 | `91aa3dae6e07423fbad2adb1351ad86d` | 2560x2460 | `PASS (Minor)` | Studio Obsidian; Links & Conversions tabs, KPIs. |
| SCR-68 | Finance Overview & Net Profit | `/finance` | SCR-04 | `59d381a46218405e8f9f4efd518143a9` | 2560x5826 | `PASS (Minor)` | Verified HTML: `h1`, `tabular-nums`, Net Profit breakdown OK; 22-item sidebar & `Clipflow Studio OS` label. |
| SCR-69 | Expenses & Subscriptions Ledger | `/finance/expenses` | SCR-68 | `a9f53102b76c44e3875f47f31a5f30a5` | 2560x4206 | `PASS (Minor)` | Studio Obsidian; Ledger, Subscriptions, Audit History tabs. |
| SCR-70 | AI Budgets & Provider Pricing | `/finance/budgets` | SCR-68 | `ad9b8b32e45c409a947292bbcf8a3418` | 2560x4726 | `PASS (Minor)` | Studio Obsidian; Budget Caps, AI Usage, Provider Pricing tabs. |
| SCR-71 | Paid Operation Approvals & Reconciliation | `/finance/approvals` | SCR-68 | `1baf7fb1628641e593d73b2b6aa12193` | 2560x4402 | `PASS (Minor)` | Studio Obsidian; Spending Approvals & Cost Reconciliation tabs. |
| SCR-72 | Social Accounts & Channels | `/social-accounts` | SCR-04 | `d8787f822ff34a11a95f44534a6a764b` | 2560x2618 | `PASS (Minor)` | Studio Obsidian; YouTube & Instagram cards, token health, no secrets. |
| SCR-73 | Social Account Settings & Permissions | `/social-accounts/[accountId]` | SCR-72 | `5f902d423fad489baa7ce9cbe12e1f21` | 2560x2048 | `PASS (Minor)` | Studio Obsidian; Permissions & Content Settings tabs. |
| SCR-74 | Publishing Calendar | `/calendar` | SCR-04 | `df3b14c138ba4181b61471837a91f0bf` | 2560x2700 | `NEEDS_SYNC` | Early Studio Obsidian redesign cohort; sync sidebar to 19-item canonical nav. |
| SCR-75 | Publish & Schedule Composer | `/publish/new` | SCR-74 | `af30262c2a124a658214498bca1cd4b7` | 2560x4342 | `PASS (Minor)` | Verified HTML: exact 19-item canonical nav, `h1`, 3-step flow OK; remove 1 sample emoji (`💀`) & `OS` suffix. |
| SCR-76 | Publication History, Queue & Retries | `/publish/history` | SCR-74 | `384d93e1499f446da17015237036ed5a` | 3712x2146 | `PASS (Minor)` | Studio Obsidian; status filters, table, detail drawer; `3712px` width. |
| SCR-77 | Content Performance Dashboard | `/analytics` | SCR-04 | `3a29e173b13a4cb8939f628ddb9eac24` | 3712x2176 | `PASS (Minor)` | Verified HTML: exact 19-item nav, 4 tabs, KPIs OK; remove `TikTok` filter/sync text, add `<h1>`, `3712px` width. |
| SCR-78 | Workspace & Project Comparison | `/analytics/compare` | SCR-77 | `677e066c0f904f86afccc61ccb19e71a` | 2560x2800 | `PASS (Minor)` | Studio Obsidian; Workspace & Project Comparison tabs. |
| SCR-79 | AI Performance Insights | `/analytics/recommendations` | SCR-77 | `3bd8082fd71d4545b7064151af0dfc12` | 2560x3004 | `PASS (Minor)` | Studio Obsidian; Active & History tabs. |
| SCR-80 | Learning Hub | `/learning` | SCR-04 | `f897e533cbbe4e889ed892cfdb677d24` | 3520x5986 | `NEEDS_SYNC` | Verified HTML: legacy 13-item nav, wrong breadcrumb (`Editing Toolkit`), 5+ emojis (`✨🚀✂🎬💬`), no `tabular-nums`. |
| SCR-81 | Lesson Details & Learning Path | `/learning/[id]` | SCR-80 | `5ad2e4f1e6ae4181ad4047b1a300c590` | 2560x7220 | `NEEDS_SYNC` | Original `Existing` cohort: legacy 13-item sidebar, missing `tabular-nums`. |

---

## 4. Non-Canonical Screens (23 Objects)

### 4.1 Outdated Pre-Redesign Screens (9)
These 9 screens correspond to the original `Needs Redesign` items in `SCREEN_INVENTORY.md` and `DESIGN.md` Section 8. They have been superseded by Studio Obsidian redesigns and should be deleted when cleanup is authorized.

| Outdated Stitch ID | Stitch Title | Superseded By (Canonical ID) |
|---|---|---|
| `7e5496035240409c99a9b88914cc5a31` | Clipflow - Creator Studio Dashboard | SCR-04 (`2fa1b5460730489f8f9284c358b0fcd0`) |
| `db1957f236674219bd4e1d77c2fa7f07` | Clipflow - Creator Studio Projects | SCR-08 (`091ace0e1ab94406876dae6b15371bfa`) |
| `d5bbe996188e40289ee4eef35c5ff96b` | Clipflow - Creator Studio Create New Project | SCR-09 (`9f17d252553a4d68934b52bc16319dc3`) |
| `d0a36946ea90401ab79fb03d5411be16` | Clipflow - Creator Studio Project Overview | SCR-10 (`b858de12944540aab233bee9fe991520`) |
| `9983907ad67f41ff85a9d62f9e839e45` | Clipflow - Creator Studio Asset Library (Redesigned) | SCR-15 (`04820950c8b749729310b7f58cd41221`) |
| `c93d318db14c4a28a484097aeb899ca8` | Clipflow - Creator Studio Asset Details & Preview | SCR-16 (`066559a0ee114779b59fadc683f29987`) |
| `e1f2351afdb24399beb3ec6caf0ebb50` | Clipflow - Creator Studio Calendar & Deadlines | SCR-74 (`df3b14c138ba4181b61471837a91f0bf`) |
| `17a641bf82ff469c94a3a0c3d4f03b1d` | Clipflow - Creator Studio Notifications & Account Settings | SCR-22 (`9149b068a34a400395fe97bb8481d466`) & SCR-23 (`50bb68139553408b8dd6e86a796115d1`) |
| `ee3170b32102429fb1389a33705c037a` | Clipflow - Creator Studio AI Production Assistant | SCR-64 (`2d5a565729af408aa02cc3269a575b34`) |

### 4.2 Duplicate Screens from Timeout Retries (14)
These 14 screens are redundant copies generated during Stitch MCP timeout retries.

| Duplicate Stitch ID | Stitch Title | Canonical ID |
|---|---|---|
| `645e824f94634f13be73aca494de42ec` | Clipflow - Creator Studio Background Jobs (Studio Obsidian) | SCR-20 (`8dc01a6ca5534e928eb2810fc1169975`) |
| `a38a67eb170f43019df6beeb9ef87233` | Clipflow - Creator Studio Clipping Studio: Style & Branding (Studio Obsidian) | SCR-27 (`a6a6baf62a3447b8af0380544f023651`) |
| `23dcc58769f245e89a7b11a46332b067` | Clipflow - Creator Studio AI Video Studio: Mode & Style Setup (Studio Obsidian) | SCR-38 (`318a1651e8344c36a429e022c7a62d7b`) |
| `99843fd15b814ccfa2f91f7ca8212452` | Clipflow - Creator Studio AI Video Studio: Storyboard & Scenes (Studio Obsidian) | SCR-39 (`f674af7c299d4dd7b27cc1d63b9d3ef6`) |
| `49a5185af9b7403bb1da6f4e6b04ba49` | Clipflow - Creator Studio AI Video Studio: Storyboard & Scenes (Studio Obsidian) | SCR-39 (`f674af7c299d4dd7b27cc1d63b9d3ef6`) |
| `3c1ee48a32354ce3845a6e1723065252` | Clipflow - Creator Studio AI Video Studio: Storyboard & Scenes (Studio Obsidian) | SCR-39 (`f674af7c299d4dd7b27cc1d63b9d3ef6`) |
| `c257b37af6ad4adcb6cbba34b0800a27` | Clipflow - Creator Studio AI Video Studio: Transitions & Assembly (Studio Obsidian) | SCR-40 (`3fa05f9fc1be4396a76f0bd6659859a0`) |
| `4a8bf818a4b34ac3a1059b00c04c7309` | Clipflow - Creator Studio AI Video Studio: Preview & Export (Studio Obsidian) | SCR-41 (`7823c125bddf45de9389f558c893e978`) |
| `d68b725b071040cc8a764ed61bcfd60a` | Clipflow - Creator Studio Audio Library & Voiceover Studio (Studio Obsidian) | SCR-48 (`457db602f3a64b428d7ac3a3482fa727`) |
| `e2d74cfb021a4818a9a1b0131415bb62` | Clipflow - Creator Studio Motion Graphics & Remotion Studio (Studio Obsidian) | SCR-49 (`305f9379a520438f8a9b1cac5c1da756`) |
| `1cacf54e8a40410d853a660efeb008eb` | Clipflow - Creator Studio Template Library (Studio Obsidian) | SCR-51 (`ba838de6b868489ca98a8eb9eef33504`) |
| `1dac78d247994842b3289c8408bad1df` | Clipflow - Creator Studio Template Editor & Versioning (Studio Obsidian) | SCR-52 (`643173536e8649f095a2218d0127437a`) |
| `e454dc9d120641d2aa499d9dc6644cc1` | Clipflow - Creator Studio Export Package Review & Download (Studio Obsidian) | SCR-54 (`a0122542bd1747d59bb170d82c213ea4`) |
| `cdbd02e59f854dbeae356c967668475d` | Clipflow - Creator Studio Export Package Review & Download (Studio Obsidian) | SCR-54 (`a0122542bd1747d59bb170d82c213ea4`) |

---

## 5. Recommended Fixes (Prioritized)

1. **P0 — Implement Shared Next.js AppShell (`<Sidebar>` + `<TopHeader>`) in Code:** Rather than regenerating all `NEEDS_SYNC` Stitch screens, enforce the exact `DESIGN.md` Section 4 19-item / 5-group sidebar (`Clipflow Studio` brand, `w-60`, `#1a1b21`), `fixed top-0 left-60 right-0 h-16` glass header, dynamic route breadcrumbs, and `tabular-nums` in one shared layout component during Next.js buildout.
2. **P1 — Clean Up Stitch Project (Optional):** Delete the **23** non-canonical screens (9 outdated pre-redesign + 14 duplicates) listed in Section 4 so Stitch contains strictly the 81 canonical screens.
3. **P1 — Fix Content & Scope Leaks in `SCR-75`, `SCR-77`, and `SCR-80`:**
   - `SCR-75`: Remove the `💀` emoji from sample video title/caption.
   - `SCR-77`: Remove `TikTok` from platform filter pills and sync status banner (YouTube & Instagram only), and add semantic `<h1>`.
   - `SCR-80`: Fix header breadcrumb (`Dashboard / Learning Hub`), remove all UI emojis (`✨`, `🚀`, `✂`, `🎬`, `💬`), and add `tabular-nums` on course progress/durations.
4. **P2 — Semantic `<h1>` & Surface Consistency:** Add semantic `<h1>` headings to `SCR-24` and `SCR-46`, and set `<body>` background on `SCR-46` to `bg-surface-container-lowest` (`#0c0e13`).
