# Clipflow Creator Studio — Expanded Screen Inventory

**Source Roadmap:** [15_IMPLEMENTATION_PLANNING.md](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/Documentation/15_IMPLEMENTATION_PLANNING.md) (Phase 00 – Phase 24)  
**Stitch Project:** `projects/7193177268084455593` (**Studio Obsidian**, 28 existing screens)  
**Scope:** Complete inventory of standalone screens (main pages, subpages, detail views, and individual studio workflow steps) alongside a clear separation of reusable components, dialogs/modals, tabs, forms, and global UI states. Backend-only tasks (DB connectivity, FFmpeg/Whisper CLI setup, worker leases, unit/API tests, cloud infra) are excluded.

---

## Executive Summary & Module-Wise Screen Counts

| # | Module | Existing | Needs Redesign | Missing | Total |
|---|---|---:|---:|---:|---:|
| 1 | Auth & Account | 3 | 0 | 0 | 3 |
| 2 | Dashboard & Workspaces | 0 | 1 | 3 | 4 |
| 3 | Projects & Workspaces | 3 | 3 | 1 | 7 |
| 4 | Media Storage & Assets | 1 | 2 | 2 | 5 |
| 5 | Background Jobs & Operations | 0 | 1 | 3 | 4 |
| 6 | Clipping Studio (Phase 06) | 0 | 0 | 5 | 5 |
| 7 | Storyboard Engine (Phase 08) | 0 | 0 | 4 | 4 |
| 8 | UGC Studio (Phase 09) | 0 | 0 | 5 | 5 |
| 9 | AI Video Studio (Phase 10) | 0 | 0 | 4 | 4 |
| 10 | Reference Studio (Phase 11) | 1 | 0 | 3 | 4 |
| 11 | Native Video Editor, Audio & Motion (Phase 12–13) | 1 | 0 | 4 | 5 |
| 12 | Templates & Exports (Phase 14) | 0 | 0 | 4 | 4 |
| 13 | Campaign Discovery & Submissions (Phase 15) | 7 | 0 | 0 | 7 |
| 14 | Trend Research, AI Intelligence & Affiliates (Phase 07, 16–17) | 1 | 1 | 4 | 6 |
| 15 | Finance & Cost Management (Phase 18) | 0 | 0 | 4 | 4 |
| 16 | Social Media & Publishing (Phase 19–20) | 0 | 1 | 4 | 5 |
| 17 | Analytics & Recommendations (Phase 21) | 0 | 0 | 3 | 3 |
| 18 | Learning Hub — Preserved | 2 | 0 | 0 | 2 |
| **Total** | **All 18 Modules** | **19** | **9** | **53** | **81** |

> **Stitch Reconciliation:** All **28** existing Stitch screens are accounted for (`19 Existing` + `9 Needs Redesign` = `28`). **53** additional standalone screens are `Missing` to cover every user-facing workflow across Phases 01–24.

---

## Standalone Screens vs. Consolidated Tabs, Dialogs & UI States

To prevent screen bloat and duplicate pages, all **153** proposed views (`CF-001`–`CF-153`) have been reconciled into **81 standalone screens** without losing any functionality:

| Artifact Category | Count | Role in Architecture |
|---|---:|---|
| **Standalone Screens** | **81** | Routable Next.js pages (`31` Main Pages, `30` Subpages & Detail Views, `20` Workflow Step Views) |
| **Consolidated Tabs** | **36** | Named sub-views merged as tabs inside parent screens (e.g., Workspace Accounts, Project Settings, Archived Projects, Worker Diagnostics, Product Analysis, Ad Concepts, Audio Mixer, YouTube/Instagram/Google Trends tabs, Cost Reconciliation) |
| **Shared Dialogs & Drawers** | **18** | Modals & slide-over drawers (Cost Approval Gate, Publication Approval, Delete/Archive/Restore, Asset-in-Use, Unsaved Changes, Upload Validation, Cancel/Retry Job, Provider Unavailable, Scene Regeneration, Export Validation, Disconnect Account, Missed Schedule, Cleanup/Restore, Create Submission, Add Expense/Subscription, Job/Transaction/Post Detail Drawers) |
| **Global UI States** | **11** | First-use Empty, Filtered Empty, Skeleton Loader, Inline Validation, Offline, Unauthorized (`CF-007`), Expired Session (`CF-006`), Quota/Budget Blocked, Partial Provider Data, Job States (`queued/running/failed/cancelled/recovered`), Success with Verified Result |
| **Deferred (Phase 24)** | **2** | `CF-152` Cloud Configuration & `CF-153` Team Collaboration (out of current local-first V1.0 scope) |

---

## 1. Auth & Account (3 Screens)

### SCR-01 — Creator Studio Login
- **Module:** Auth & Account
- **Page Title:** Clipflow - Creator Studio Login
- **Type:** Main Page
- **Parent Page:** None (Public Auth)
- **Purpose:** Authenticate creators into their local-first workspace.
- **Functionality:** Email/password login form, password visibility toggle, session persistence, rate-limit & credential error feedback, redirect to `/dashboard`.
- **Forms / Dialogs / States:** Login Form; Invalid Credentials / Rate-Limit Alert; Loading Submit State.
- **Suggested Route:** `/login`
- **Implementation Phase:** Phase 01 (P01-T03, P01-T04, P01-T11)
- **Status:** `Existing` (Stitch ID: `fe65dff7cf79430495713e450ac2a356`)

### SCR-02 — Creator Studio Register
- **Module:** Auth & Account
- **Page Title:** Clipflow - Creator Studio Register
- **Type:** Subpage
- **Parent Page:** SCR-01 (`/login`)
- **Purpose:** Register a new creator account.
- **Functionality:** Name, email, password, confirm password fields, Zod validation, password strength indicator, redirect to `/dashboard`.
- **Forms / Dialogs / States:** Registration Form; Field Validation Errors; Submitting State.
- **Suggested Route:** `/register`
- **Implementation Phase:** Phase 01 (P01-T03)
- **Status:** `Existing` (Stitch ID: `50c1d58ae74e4f668002cf158a287ca7`)

### SCR-03 — Forgot & Reset Password
- **Module:** Auth & Account
- **Page Title:** Clipflow - Creator Studio Forgot & Reset Password
- **Type:** Workflow Step (2-Step Auth)
- **Parent Page:** SCR-01 (`/login`)
- **Purpose:** Secure OTP-based password recovery and reset.
- **Functionality:** Step 1: Request OTP by email; Step 2: Verify OTP + set new password; rate-limit protection.
- **Workflow Steps / Forms:** Step 1 Email OTP Request Form → Step 2 OTP + New Password Form → Success Confirmation.
- **Suggested Route:** `/forgot-password`
- **Implementation Phase:** Phase 01 (P01-T10, P01-T11)
- **Status:** `Existing` (Stitch ID: `988b733da9314e16ae71934b89fd677a`)

---

## 2. Dashboard & Workspaces (4 Screens)

### SCR-04 — Creator Studio Dashboard
- **Module:** Dashboard & Workspaces
- **Page Title:** Clipflow - Creator Studio Dashboard
- **Type:** Main Page
- **Parent Page:** None (App Home)
- **Purpose:** Unified creator command center answering *"What do you want to create today?"* with live operational visibility.
- **Functionality:** Creation launcher (AI Clipping, AI UGC, AI Video, Reference-to-Video, Video Editing, Earning Opportunities, Trend Research, Social Media), workspace switcher, recent projects, active background jobs, upcoming publishing schedule, earnings/expense/available budget cards, template shortcuts, system health badge.
- **Child Pages / Dialogs / States:** Child: SCR-05 (`/workspaces`), SCR-08 (`/projects`), SCR-20 (`/jobs`); Quick-Launch Studio Dialog; Loading Skeletons, Empty State, Error/Retry Banner.
- **Suggested Route:** `/dashboard`
- **Implementation Phase:** Phase 22 (P22-T01–T18; base shell Phase 01/02)
- **Status:** `Needs Redesign` (Stitch ID: `7e5496035240409c99a9b88914cc5a31`)

### SCR-05 — Workspaces Directory
- **Module:** Dashboard & Workspaces
- **Page Title:** Workspaces Directory
- **Type:** Main Page
- **Parent Page:** SCR-04 (`/dashboard`)
- **Purpose:** View, switch, and manage independent brand workspaces (Gaming, Fashion, Beauty, AI Viral, Affiliate).
- **Functionality:** Workspace cards with active project count, connected social accounts, and workspace budget summary; switch active workspace; archive/restore workspace.
- **Child Pages / Dialogs:** Child: SCR-06 (`/workspaces/[workspaceId]`), SCR-07 (`/workspaces/[workspaceId]/brand`); Quick Create Workspace Dialog.
- **Suggested Route:** `/workspaces`
- **Implementation Phase:** Phase 02 (P02-T06, P02-T11)
- **Status:** `Missing`

### SCR-06 — Workspace Detail & Create/Edit
- **Module:** Dashboard & Workspaces
- **Page Title:** Workspace Detail & Configuration
- **Type:** Detail View / Form Page
- **Parent Page:** SCR-05 (`/workspaces`)
- **Purpose:** Create a new workspace or inspect/edit an existing workspace's projects, members/ownership, and budget cap.
- **Functionality:** Workspace name, niche/category, description, workspace budget link, associated projects list, ownership verification, archive confirmation.
- **Tabs / Forms:** Tabs: Overview, Projects, Brand Kit (SCR-07); Workspace Form; Archive Confirmation Dialog.
- **Suggested Route:** `/workspaces/[workspaceId]` (and `/workspaces/new`)
- **Implementation Phase:** Phase 02 (P02-T06, P02-T08, P02-T11)
- **Status:** `Missing`

### SCR-07 — Workspace Brand Kit & Defaults
- **Module:** Dashboard & Workspaces
- **Page Title:** Workspace Brand Kit & Defaults
- **Type:** Subpage
- **Parent Page:** SCR-06 (`/workspaces/[workspaceId]`)
- **Purpose:** Configure brand identity assets and default production settings per workspace.
- **Functionality:** Upload brand logo/watermark, set brand color palette & font defaults, default caption preset, default intro/outro template, default aspect ratio (9:16).
- **Forms / States:** Brand Kit Form; Live Watermark/Caption Preview; Save Confirmation Toast.
- **Suggested Route:** `/workspaces/[workspaceId]/brand`
- **Implementation Phase:** Phase 02 (P02-T07)
- **Status:** `Missing`

---

## 3. Projects & Workspaces (7 Screens)

### SCR-08 — Projects Directory
- **Module:** Projects & Workspaces
- **Page Title:** Clipflow - Creator Studio Projects
- **Type:** Main Page
- **Parent Page:** SCR-04 (`/dashboard`)
- **Purpose:** Browse, filter, and manage all projects across workspaces and studio types.
- **Functionality:** Filter by workspace, project type (`CLIPPING`, `UGC`, `AI_VIDEO`, `REFERENCE_VIDEO`, `VIDEO_EDITING`), and lifecycle status; grid/table toggle; search; archive/unarchive; "New Project" CTA.
- **Child Pages / Dialogs:** Child: SCR-09 (`/projects/new`), SCR-10 (`/projects/[id]`); Archive Confirmation Dialog; Empty State.
- **Suggested Route:** `/projects`
- **Implementation Phase:** Phase 02 (P02-T01–T04, P02-T08, P02-T12)
- **Status:** `Needs Redesign` (Stitch ID: `db1957f236674219bd4e1d77c2fa7f07`)

### SCR-09 — Create New Project
- **Module:** Projects & Workspaces
- **Page Title:** Clipflow - Creator Studio Create New Project
- **Type:** Subpage (Creation Form)
- **Parent Page:** SCR-08 (`/projects`)
- **Purpose:** Configure and launch a new project tied to a workspace and studio workflow.
- **Functionality:** Workspace selector, project type selector (5 studio types), title/description, studio-specific configuration (target aspect ratio, duration, linked campaign or trend), validation & redirect to studio.
- **Forms / States:** Multi-section Project Creation Form; Conditional Studio Config Fields.
- **Suggested Route:** `/projects/new`
- **Implementation Phase:** Phase 02 (P02-T02, P02-T08, P02-T09)
- **Status:** `Needs Redesign` (Stitch ID: `d5bbe996188e40289ee4eef35c5ff96b`)

### SCR-10 — Project Overview
- **Module:** Projects & Workspaces
- **Page Title:** Clipflow - Creator Studio Project Overview
- **Type:** Detail View (Main Hub)
- **Parent Page:** SCR-08 (`/projects`)
- **Purpose:** Central hub for a project's status, studio entry point, linked assets, and subpages.
- **Functionality:** Lifecycle status badge & transition controls, "Open in Studio" primary CTA, linked workspace/campaign/trend cards, quick stats, archive action.
- **Child Pages / Tabs / Dialogs:** Tabs: Overview, Planning (SCR-11), Tasks (SCR-12), Storyboard (SCR-29), Drafts (SCR-13), Activity (SCR-14); Archive/Delete Confirmation Dialog.
- **Suggested Route:** `/projects/[id]`
- **Implementation Phase:** Phase 02 (P02-T03, P02-T05, P02-T12)
- **Status:** `Needs Redesign` (Stitch ID: `d0a36946ea90401ab79fb03d5411be16`)

### SCR-11 — Content Planning
- **Module:** Projects & Workspaces
- **Page Title:** Clipflow - Creator Studio Content Planning
- **Type:** Subpage
- **Parent Page:** SCR-10 (`/projects/[id]`)
- **Purpose:** Plan hooks, creative angles, target platforms, and deliverables for a project.
- **Functionality:** Content brief table, hook/angle notes, platform deliverable rows, inline editing, status pills.
- **Forms / Dialogs:** Add Deliverable Row Form; Inline Brief Editor.
- **Suggested Route:** `/projects/[id]/planning`
- **Implementation Phase:** Phase 02
- **Status:** `Existing` (Stitch ID: `ed9b29f831b54f29912d44419e8fc3dc`)

### SCR-12 — Project Tasks & Checklist
- **Module:** Projects & Workspaces
- **Page Title:** Clipflow - Creator Studio Project Tasks & Checklist
- **Type:** Subpage
- **Parent Page:** SCR-10 (`/projects/[id]`)
- **Purpose:** Track production tasks, subtasks, and completion checklists.
- **Functionality:** Task list with checkboxes, subtask progress, priority/status filters, add/edit task, completion progress bar.
- **Forms / Dialogs:** Add/Edit Task Drawer; Filter Bar.
- **Suggested Route:** `/projects/[id]/tasks`
- **Implementation Phase:** Phase 02
- **Status:** `Existing` (Stitch ID: `7e76e526abc149bdb4e0652be8774811`)

### SCR-13 — Drafts & Revisions
- **Module:** Projects & Workspaces
- **Page Title:** Clipflow - Creator Studio Drafts & Revisions
- **Type:** Subpage
- **Parent Page:** SCR-10 (`/projects/[id]`)
- **Purpose:** Manage script, storyboard, and video draft iterations and review feedback.
- **Functionality:** Version list, revision notes, approve/request changes actions, restore previous draft.
- **Dialogs / States:** Compare Revision Modal; Approval Confirmation Dialog.
- **Suggested Route:** `/projects/[id]/drafts`
- **Implementation Phase:** Phase 02 / Phase 08
- **Status:** `Existing` (Stitch ID: `5af561465eba4d708ff41c96c964c347`)

### SCR-14 — Project Activity & Archive History
- **Module:** Projects & Workspaces
- **Page Title:** Project Activity & Archive History
- **Type:** Subpage
- **Parent Page:** SCR-10 (`/projects/[id]`)
- **Purpose:** Audit all actions, status changes, AI generations, and exports within a project.
- **Functionality:** Chronological activity timeline, filter by event type (Status, Media, AI, Export, Publish), restore archived state.
- **Suggested Route:** `/projects/[id]/activity`
- **Implementation Phase:** Phase 02 (P02-T10, P02-T12)
- **Status:** `Missing`

---

## 4. Media Storage & Assets (5 Screens)

### SCR-15 — Asset Library
- **Module:** Media Storage & Assets
- **Page Title:** Clipflow - Creator Studio Asset Library
- **Type:** Main Page
- **Parent Page:** SCR-04 (`/dashboard`)
- **Purpose:** Browse, search, and organize all uploaded and generated media files.
- **Functionality:** Filter by type (Video, Image, Audio, Transcript), workspace, and project; grid/list view; bulk select; disk usage bar; deletion protection warnings.
- **Child Pages / Dialogs:** Child: SCR-16 (`/assets/[id]`), SCR-17 (`/assets/upload`), SCR-18 (`/assets/storage`); Delete-in-Use Warning Dialog; Empty State.
- **Suggested Route:** `/assets`
- **Implementation Phase:** Phase 03 (P03-T11, P03-T12)
- **Status:** `Needs Redesign` (Stitch ID: `9983907ad67f41ff85a9d62f9e839e45` — align `obsidian` tokens & 11-item nav to unified `Studio Obsidian` M3 design system)

### SCR-16 — Asset Details & Preview
- **Module:** Media Storage & Assets
- **Page Title:** Clipflow - Creator Studio Asset Details & Preview
- **Type:** Detail View
- **Parent Page:** SCR-15 (`/assets`)
- **Purpose:** Stream/preview a media file, inspect FFprobe technical metadata, and manage downloads or project associations.
- **Functionality:** HTTP Range streaming video/audio player or image viewer, metadata panel (codec, resolution, FPS, duration, size, storage key), linked projects/scenes, download & protected delete.
- **Dialogs / States:** Protected Delete Modal; Loading/Buffering State.
- **Suggested Route:** `/assets/[id]`
- **Implementation Phase:** Phase 03 (P03-T09, P03-T10, P03-T12)
- **Status:** `Needs Redesign` (Stitch ID: `c93d318db14c4a28a484097aeb899ca8` — fix `w-64` sidebar width and token mismatch)

### SCR-17 — Upload & Add Assets
- **Module:** Media Storage & Assets
- **Page Title:** Clipflow - Creator Studio Upload & Add Assets
- **Type:** Subpage (Creation Form)
- **Parent Page:** SCR-15 (`/assets`)
- **Purpose:** Upload local media files or import authorized external media URLs.
- **Functionality:** Drag-and-drop multipart uploader, file type & size validation, per-file progress bars, workspace/project assignment, validated external URL import.
- **Forms / States:** Upload Dropzone Form; Validation Error Banner; Upload Progress List.
- **Suggested Route:** `/assets/upload`
- **Implementation Phase:** Phase 03 (P03-T05, P03-T06, P03-T08)
- **Status:** `Existing` (Stitch ID: `d1e1082c5978427da6150e73ef51c034`)

### SCR-18 — Storage & Disk Space Monitor
- **Module:** Media Storage & Assets
- **Page Title:** Storage & Disk Space Monitor
- **Type:** Subpage
- **Parent Page:** SCR-15 (`/assets`)
- **Purpose:** Monitor local disk space usage and clean up temporary/proxy files.
- **Functionality:** Storage breakdown gauge (raw sources, proxies, exports, temp files), orphaned file detector, one-click temp cleanup, low-disk warning thresholds.
- **Dialogs:** Cleanup Confirmation Dialog.
- **Suggested Route:** `/assets/storage`
- **Implementation Phase:** Phase 03 (P03-T13–T15)
- **Status:** `Missing`

### SCR-19 — Media Backup & Restoration
- **Module:** Media Storage & Assets
- **Page Title:** Media Backup & Restoration
- **Type:** Subpage
- **Parent Page:** SCR-18 (`/assets/storage`)
- **Purpose:** Create, verify, and restore local media and MongoDB backups.
- **Functionality:** Backup schedule & history log, manual "Run Backup" trigger, integrity verification status, restore-from-backup workflow.
- **Dialogs:** Restore Confirmation & Warning Dialog.
- **Suggested Route:** `/assets/backups`
- **Implementation Phase:** Phase 03 (P03-T16) & Phase 23 (P23-T17–T19)
- **Status:** `Missing`

---

## 5. Background Jobs & Operations (4 Screens)

### SCR-20 — Background Jobs Queue
- **Module:** Background Jobs & Operations
- **Page Title:** Background Jobs Queue
- **Type:** Main Page
- **Parent Page:** SCR-04 (`/dashboard`)
- **Purpose:** Monitor and control asynchronous processing, AI generation, rendering, and sync jobs.
- **Functionality:** Filter by status (Queued, Running, Completed, Failed, Cancelled) and job type, live progress bars, worker heartbeat & concurrency gauge, bulk cancel/retry.
- **Child Pages / Tabs:** Child: SCR-21 (`/jobs/[jobId]`); Tabs: Active Queue, Scheduled Jobs, History.
- **Suggested Route:** `/jobs`
- **Implementation Phase:** Phase 04 (P04-T07, P04-T11, P04-T15–T18) & Phase 22 (P22-T06, P22-T12)
- **Status:** `Missing`

### SCR-21 — Job Details & Execution Logs
- **Module:** Background Jobs & Operations
- **Page Title:** Job Details & Execution Logs
- **Type:** Detail View
- **Parent Page:** SCR-20 (`/jobs`)
- **Purpose:** Inspect a single background job's execution trace, parent-child dependencies, retries, and error output.
- **Functionality:** Parent-child job tree, dependency graph, worker lease & heartbeat timestamp, retry count, stdout/stderr/FFmpeg logs, manual retry or cancel button.
- **Suggested Route:** `/jobs/[jobId]`
- **Implementation Phase:** Phase 04 (P04-T08–T14)
- **Status:** `Missing`

### SCR-22 — Notification Center
- **Module:** Background Jobs & Operations
- **Page Title:** Notification Center
- **Type:** Main Page
- **Parent Page:** SCR-04 (`/dashboard`)
- **Purpose:** Central inbox for job completions, campaign deadlines, budget alerts, and publishing outcomes.
- **Functionality:** Unread/All/Archived tabs, mark as read, deep links to affected project/job/campaign, empty state.
- **Suggested Route:** `/notifications`
- **Implementation Phase:** Phase 15 (P15-T15) & Phase 22 (P22-T13)
- **Status:** `Missing` *(currently merged into SCR-23)*

### SCR-23 — Account, Security & Studio Settings
- **Module:** Background Jobs & Operations
- **Page Title:** Clipflow - Creator Studio Notifications & Account Settings
- **Type:** Main Page
- **Parent Page:** SCR-04 (`/dashboard`)
- **Purpose:** Manage user account, security, notification preferences, local engine paths, and AI provider status.
- **Functionality:** Profile & password change, notification channel preferences, local engine health (FFmpeg, FFprobe, Whisper, Remotion), AI provider connection status, default export settings.
- **Tabs / Forms:** Tabs: Profile & Security, Notifications, Engines & Providers, Export Defaults.
- **Suggested Route:** `/settings`
- **Implementation Phase:** Phase 01 / Phase 07 / Phase 22
- **Status:** `Needs Redesign` (Stitch ID: `17a641bf82ff469c94a3a0c3d4f03b1d` — separate Notification Center to `/notifications` and add local engine/provider status)

---

## 6. Clipping Studio — Phase 06 (5 Screens)

> **Studio Workflow:** Source Ingestion → Transcription → Moment Selection → Vertical Styling & Branding → Clip Review & Bulk Export

### SCR-24 — Clipping Studio: Source Setup & Metadata
- **Module:** Clipping Studio
- **Page Title:** Clipping Studio — Source Setup & Metadata
- **Type:** Workflow Step 1 (Studio Entry)
- **Parent Page:** SCR-10 (`/projects/[id]`)
- **Purpose:** Connect an authorized source video to a clipping project and validate its technical metadata.
- **Functionality:** Select from Asset Library or upload new source video, display FFprobe metadata (duration, resolution, FPS, audio streams), validate media compatibility, trigger audio extraction & Whisper transcription.
- **Child Pages / Stepper:** 5-step Studio Stepper → SCR-25, SCR-26, SCR-27, SCR-28.
- **Suggested Route:** `/studio/clipping/[projectId]`
- **Implementation Phase:** Phase 06 (P06-T01–T03)
- **Status:** `Missing`

### SCR-25 — Clipping Studio: Transcription & Transcript
- **Module:** Clipping Studio
- **Page Title:** Clipping Studio — Transcription & Transcript
- **Type:** Workflow Step 2
- **Parent Page:** SCR-24 (`/studio/clipping/[projectId]`)
- **Purpose:** Run local Whisper transcription and inspect/search the timestamped transcript.
- **Functionality:** Transcription job progress bar, synchronized video player + clickable timestamped transcript, keyword search, inline transcript text corrections, SRT/VTT preview.
- **Suggested Route:** `/studio/clipping/[projectId]/transcript`
- **Implementation Phase:** Phase 06 (P06-T04–T05)
- **Status:** `Missing`

### SCR-26 — Clipping Studio: Moment Selection
- **Module:** Clipping Studio
- **Page Title:** Clipping Studio — Clip Discovery & Moment Selection
- **Type:** Workflow Step 3
- **Parent Page:** SCR-24 (`/studio/clipping/[projectId]`)
- **Purpose:** Identify and validate candidate short-form clips manually or using AI-assisted viral moment detection.
- **Functionality:** Timeline range selector (manual in/out timestamps), "Detect Viral Moments" AI trigger (with cost confirmation), candidate clip cards with virality rationale & duration, timestamp overlap/bounds validation, "Extract Selected Clips" bulk job button.
- **Dialogs:** AI Moment Detection Cost Approval Dialog.
- **Suggested Route:** `/studio/clipping/[projectId]/moments`
- **Implementation Phase:** Phase 06 (P06-T06–T09)
- **Status:** `Missing`

### SCR-27 — Clipping Studio: Vertical Styling & Branding
- **Module:** Clipping Studio
- **Page Title:** Clipping Studio — Vertical Framing, Captions & Branding
- **Type:** Workflow Step 4
- **Parent Page:** SCR-24 (`/studio/clipping/[projectId]`)
- **Purpose:** Configure 9:16 vertical framing, caption styles, zoom effects, brand overlays, and AI metadata per clip or in bulk.
- **Functionality:** 9:16 crop/position preview, caption style presets (font, highlight color, position), basic zoom effect toggle, workspace brand overlay/watermark toggle, generate AI clip titles, hooks, captions, SEO keywords & cover images.
- **Forms / Tabs:** Tabs: Framing & Zoom, Captions, Branding, Titles & SEO; Bulk Apply Toggle.
- **Suggested Route:** `/studio/clipping/[projectId]/style`
- **Implementation Phase:** Phase 06 (P06-T10–T17)
- **Status:** `Missing`

### SCR-28 — Clipping Studio: Clip Review & Bulk Export
- **Module:** Clipping Studio
- **Page Title:** Clipping Studio — Clip Review & Bulk Export
- **Type:** Workflow Step 5
- **Parent Page:** SCR-24 (`/studio/clipping/[projectId]`)
- **Purpose:** Review each rendered short clip individually, approve or adjust, and export in bulk.
- **Functionality:** Extracted clips grid with 9:16 preview player, approve/reject/re-edit controls, "Open in Native Editor" shortcut, bulk HD export trigger, download export package.
- **Suggested Route:** `/studio/clipping/[projectId]/review`
- **Implementation Phase:** Phase 06 (P06-T18–T20)
- **Status:** `Missing`

---

## 7. Storyboard Engine — Phase 08 (4 Screens)

### SCR-29 — Storyboard Editor
- **Module:** Storyboard Engine
- **Page Title:** Storyboard Editor
- **Type:** Main Studio Subpage
- **Parent Page:** SCR-10 (`/projects/[id]`)
- **Purpose:** Shared scene-based production planner and timeline for UGC, AI Video, and Reference Studios.
- **Functionality:** Ordered scene cards (Hook, Intro, Demo, Benefits, CTA), total & per-scene duration validation, drag-and-drop scene reordering, add/delete scene, scene prompt & camera direction fields, "Generate Storyboard" AI button, "Send to Render Pipeline" CTA.
- **Child Pages / Dialogs:** Child: SCR-30, SCR-31, SCR-32; AI Storyboard Generation Cost Dialog.
- **Suggested Route:** `/projects/[id]/storyboard`
- **Implementation Phase:** Phase 08 (P08-T01–T09, P08-T16)
- **Status:** `Missing`

### SCR-30 — Scene Detail & Asset Assignment
- **Module:** Storyboard Engine
- **Page Title:** Scene Detail & Asset Assignment
- **Type:** Detail View
- **Parent Page:** SCR-29 (`/projects/[id]/storyboard`)
- **Purpose:** Edit a single scene's prompt, camera direction, assigned media asset, and approval state.
- **Functionality:** Scene prompt & camera movement editor, assign existing asset or import generated media, scene preview player, approve scene toggle, regenerate individual scene.
- **Dialogs:** Asset Picker Modal; Regenerate Scene Cost Confirmation.
- **Suggested Route:** `/projects/[id]/storyboard/scenes/[sceneId]`
- **Implementation Phase:** Phase 08 (P08-T08–T09, P08-T12–T14)
- **Status:** `Missing`

### SCR-31 — Character & Product Consistency Profiles
- **Module:** Storyboard Engine
- **Page Title:** Character & Product Consistency Profiles
- **Type:** Subpage
- **Parent Page:** SCR-29 (`/projects/[id]/storyboard`)
- **Purpose:** Define reusable visual reference sheets for characters and products to maintain AI generation consistency across scenes.
- **Functionality:** Create/edit character profiles (age, wardrobe, appearance prompt, reference images), create/edit product profiles (dimensions, packaging, key visual traits, reference photos), link profiles to storyboard scenes.
- **Forms:** Character Profile Form; Product Profile Form.
- **Suggested Route:** `/projects/[id]/storyboard/profiles`
- **Implementation Phase:** Phase 08 (P08-T10–T11)
- **Status:** `Missing`

### SCR-32 — Storyboard Version History
- **Module:** Storyboard Engine
- **Page Title:** Storyboard Version History
- **Type:** Subpage
- **Parent Page:** SCR-29 (`/projects/[id]/storyboard`)
- **Purpose:** Track storyboard iterations, compare scene changes, and restore earlier versions.
- **Functionality:** Version list with timestamps & notes, side-by-side scene diff, restore version action.
- **Suggested Route:** `/projects/[id]/storyboard/versions`
- **Implementation Phase:** Phase 08 (P08-T15)
- **Status:** `Missing`

---

## 8. UGC Studio — Phase 09 (5 Screens)

> **Studio Workflow:** Product Brief & Analysis → Concept & Script → Scene Prompts & Flow/Firefly Import → Voiceover & Captions → Assembly & Export

### SCR-33 — UGC Studio: Product Brief & Image Upload
- **Module:** UGC Studio
- **Page Title:** UGC Studio — Product Brief & Image Upload
- **Type:** Workflow Step 1 (Studio Entry)
- **Parent Page:** SCR-10 (`/projects/[id]`)
- **Purpose:** Capture product details, upload product photos, and run AI product analysis.
- **Functionality:** Product category selector (Clothing, Fashion, Makeup, Skincare, Jewellery, Gadgets, Lifestyle, Affiliate), product info form (name, USPs, price, offer), product image upload, AI visual product analysis, target audience & tone selector.
- **Child Pages / Stepper:** 5-step UGC Stepper → SCR-34, SCR-35, SCR-36, SCR-37.
- **Suggested Route:** `/studio/ugc/[projectId]`
- **Implementation Phase:** Phase 09 (P09-T01–T05)
- **Status:** `Missing`

### SCR-34 — UGC Studio: Concept & Script Generator
- **Module:** UGC Studio
- **Page Title:** UGC Studio — Concept & Script Generator
- **Type:** Workflow Step 2
- **Parent Page:** SCR-33 (`/studio/ugc/[projectId]`)
- **Purpose:** Generate advertisement concepts, UGC scripts, and link character/product consistency profiles.
- **Functionality:** Generate multiple ad concepts, edit hook/body/CTA UGC script, attach Character & Product Consistency Profiles (links to SCR-31), "Convert Script to Storyboard" button.
- **Suggested Route:** `/studio/ugc/[projectId]/script`
- **Implementation Phase:** Phase 09 (P09-T06–T09)
- **Status:** `Missing`

### SCR-35 — UGC Studio: Scene Prompts & Flow/Firefly Import
- **Module:** UGC Studio
- **Page Title:** UGC Studio — Scene Prompts & Media Generation
- **Type:** Workflow Step 3
- **Parent Page:** SCR-33 (`/studio/ugc/[projectId]`)
- **Purpose:** Generate scene-level prompts and support manual Google Flow / Adobe Firefly creation and media import.
- **Functionality:** Per-scene prompt cards with one-click copy for Google Flow (video) & Adobe Firefly (images), manual workflow checklist, drag-and-drop generated media import per scene, scene status badges.
- **Suggested Route:** `/studio/ugc/[projectId]/generate`
- **Implementation Phase:** Phase 09 (P09-T10–T14)
- **Status:** `Missing`

### SCR-36 — UGC Studio: Scene Review, Voiceover & Captions
- **Module:** UGC Studio
- **Page Title:** UGC Studio — Scene Review, Voiceover & Captions
- **Type:** Workflow Step 4
- **Parent Page:** SCR-33 (`/studio/ugc/[projectId]`)
- **Purpose:** Preview generated scenes, regenerate weak scenes, assign voiceovers, and configure captions.
- **Functionality:** Scene-by-scene video preview, regenerate scene trigger, voiceover assignment (recorded, uploaded, or approved AI voice), caption style & timing controls.
- **Suggested Route:** `/studio/ugc/[projectId]/review`
- **Implementation Phase:** Phase 09 (P09-T15–T18)
- **Status:** `Missing`

### SCR-37 — UGC Studio: Final Assembly & Export
- **Module:** UGC Studio
- **Page Title:** UGC Studio — Final Assembly & Export
- **Type:** Workflow Step 5
- **Parent Page:** SCR-33 (`/studio/ugc/[projectId]`)
- **Purpose:** Assemble all approved UGC scenes, voiceover, and captions into a 30-second promotional video and export.
- **Functionality:** Combined 30s timeline preview, "Open in Native Editor" option, export quality selector, final UGC render & download trigger.
- **Suggested Route:** `/studio/ugc/[projectId]/export`
- **Implementation Phase:** Phase 09 (P09-T19–T20)
- **Status:** `Missing`

---

## 9. AI Video Studio — Phase 10 (4 Screens)

### SCR-38 — AI Video Studio: Mode & Style Setup
- **Module:** AI Video Studio
- **Page Title:** AI Video Studio — Mode & Style Setup
- **Type:** Workflow Step 1 (Studio Entry)
- **Parent Page:** SCR-10 (`/projects/[id]`)
- **Purpose:** Configure general-purpose AI video generation mode, duration, visual style, and character consistency.
- **Functionality:** Mode selector (Text-to-Video, Image-to-Video, Faceless, Animated), target duration configuration, visual style presets, character consistency profile selector, prompt/concept input.
- **Suggested Route:** `/studio/ai-video/[projectId]`
- **Implementation Phase:** Phase 10 (P10-T01–T08)
- **Status:** `Missing`

### SCR-39 — AI Video Studio: Storyboard & Scene Generation
- **Module:** AI Video Studio
- **Page Title:** AI Video Studio — Storyboard & Scene Generation
- **Type:** Workflow Step 2
- **Parent Page:** SCR-38 (`/studio/ai-video/[projectId]`)
- **Purpose:** Generate storyboard scenes and produce scene clips via manual provider import or approved API generation.
- **Functionality:** Scene list synced with Storyboard Engine, per-scene prompt & seed/style controls, manual provider import (Google Flow) + approved API generation button with cost estimation gate, scene status & preview.
- **Dialogs:** Paid API Generation Approval Modal.
- **Suggested Route:** `/studio/ai-video/[projectId]/scenes`
- **Implementation Phase:** Phase 10 (P10-T09–T12)
- **Status:** `Missing`

### SCR-40 — AI Video Studio: Transitions & Assembly
- **Module:** AI Video Studio
- **Page Title:** AI Video Studio — Transitions & Assembly
- **Type:** Workflow Step 3
- **Parent Page:** SCR-38 (`/studio/ai-video/[projectId]`)
- **Purpose:** Configure transitions between AI-generated scenes and assemble the full video sequence.
- **Functionality:** Scene transition picker (cut, crossfade, zoom, whip), audio/BGM track attachment, sequence preview, "Open in Native Editor" handoff.
- **Suggested Route:** `/studio/ai-video/[projectId]/assemble`
- **Implementation Phase:** Phase 10 (P10-T13–T14)
- **Status:** `Missing`

### SCR-41 — AI Video Studio: Preview & Export
- **Module:** AI Video Studio
- **Page Title:** AI Video Studio — Preview & Export
- **Type:** Workflow Step 4
- **Parent Page:** SCR-38 (`/studio/ai-video/[projectId]`)
- **Purpose:** Review the assembled AI video and trigger final HD export.
- **Functionality:** Full playback review, export preset configuration, render job trigger, export package link.
- **Suggested Route:** `/studio/ai-video/[projectId]/export`
- **Implementation Phase:** Phase 10 (P10-T15)
- **Status:** `Missing`

---

## 10. Reference Studio — Phase 11 (4 Screens)

### SCR-42 — Reference Library
- **Module:** Reference Studio
- **Page Title:** Clipflow - Creator Studio Reference Library
- **Type:** Main Page
- **Parent Page:** SCR-04 (`/dashboard`)
- **Purpose:** Browse and curate saved reference videos, hook patterns, and visual style inspirations.
- **Functionality:** Reference cards grid, niche/platform/hook filters, preview modal, "Analyze in Reference Studio" CTA.
- **Suggested Route:** `/reference-library`
- **Implementation Phase:** Phase 11
- **Status:** `Existing` (Stitch ID: `fdefddeee30f4ef0a67c3893dbabdb3e`)

### SCR-43 — Reference Studio: Media Upload & Extraction
- **Module:** Reference Studio
- **Page Title:** Reference Studio — Media Upload & Extraction
- **Type:** Workflow Step 1 (Studio Entry)
- **Parent Page:** SCR-10 (`/projects/[id]`)
- **Purpose:** Upload a reference video and extract metadata, representative frames, audio, and transcript.
- **Functionality:** Reference video upload/selection, FFprobe metadata display, representative frame strip, audio extraction & Whisper transcript viewer.
- **Suggested Route:** `/studio/reference/[projectId]`
- **Implementation Phase:** Phase 11 (P11-T01–T06)
- **Status:** `Missing`

### SCR-44 — Reference Studio: Style & Pacing Breakdown
- **Module:** Reference Studio
- **Page Title:** Reference Studio — Style & Pacing Breakdown
- **Type:** Workflow Step 2
- **Parent Page:** SCR-43 (`/studio/reference/[projectId]`)
- **Purpose:** Inspect AI-extracted production techniques from the reference video.
- **Functionality:** Structured analysis cards for Visual Style, Pacing & Transitions (cut frequency), Hook Structure, Camera Movements, and Caption Styles, with frame-level timestamps.
- **Suggested Route:** `/studio/reference/[projectId]/analysis`
- **Implementation Phase:** Phase 11 (P11-T07–T11)
- **Status:** `Missing`

### SCR-45 — Reference Studio: Original Concept & Remix
- **Module:** Reference Studio
- **Page Title:** Reference Studio — Original Concept & Remix
- **Type:** Workflow Step 3
- **Parent Page:** SCR-43 (`/studio/reference/[projectId]`)
- **Purpose:** Transform reference insights into an original creative concept, storyboard, and scene prompts (avoiding unauthorized copying).
- **Functionality:** Original concept generator, original storyboard & scene-level prompts, IP/originality check reminder, handoff buttons to AI Video Studio, UGC Studio, or Native Video Editor.
- **Suggested Route:** `/studio/reference/[projectId]/remix`
- **Implementation Phase:** Phase 11 (P11-T12–T16)
- **Status:** `Missing`

---

## 11. Native Video Editor, Audio & Motion Graphics — Phase 12 & 13 (5 Screens)

### SCR-46 — Native Video Editor
- **Module:** Native Video Editor, Audio & Motion
- **Page Title:** Native Video Editor
- **Type:** Main Studio Page
- **Parent Page:** SCR-10 (`/projects/[id]`)
- **Purpose:** Non-destructive multi-track browser video editor for assembling and refining clips, audio, captions, and motion graphics.
- **Functionality:** Media bin & asset drawer, real-time preview canvas with proxy playback, playback controls & playhead, multi-track timeline (Video, Audio, Text, Captions, Motion), drag-and-drop, trim, split, reorder, crop, zoom/pan, playback speed, volume/ducking, basic transitions & filters, undo/redo stack, autosave indicator, "Render Export" CTA.
- **Child Pages / Drawers / Dialogs:** Child: SCR-47 (`/editor/[projectId]/versions`); Inspector Dock (Transform, Audio, Captions, Filters); Export Config Dialog.
- **Suggested Route:** `/editor/[projectId]`
- **Implementation Phase:** Phase 12 (P12-T01–T25) & Phase 13 (P13-T08–T24)
- **Status:** `Missing`

### SCR-47 — Editor Timeline Versions
- **Module:** Native Video Editor, Audio & Motion
- **Page Title:** Editor Timeline Versions
- **Type:** Subpage
- **Parent Page:** SCR-46 (`/editor/[projectId]`)
- **Purpose:** Browse autosaved and manual timeline snapshots and restore previous edit states.
- **Functionality:** Timeline snapshot list, track/duration summary per version, preview & restore snapshot.
- **Suggested Route:** `/editor/[projectId]/versions`
- **Implementation Phase:** Phase 12 (P12-T23)
- **Status:** `Missing`

### SCR-48 — Audio Library & Voiceover Studio
- **Module:** Native Video Editor, Audio & Motion
- **Page Title:** Audio Library & Voiceover Studio
- **Type:** Main Page
- **Parent Page:** SCR-04 (`/dashboard`)
- **Purpose:** Manage voiceovers, background music, sound effects, and audio processing tools.
- **Functionality:** Categorized audio library (Voiceovers, BGM, SFX), audio upload, in-browser voice recorder, voiceover import, approved AI voice generation (with cost estimate), audio trimming, noise reduction & ducking presets, final mix preview.
- **Tabs / Dialogs:** Tabs: Voiceovers, Music, SFX, Recorder; AI Voice Cost Approval Dialog.
- **Suggested Route:** `/audio`
- **Implementation Phase:** Phase 13 (P13-T01–T12)
- **Status:** `Missing`

### SCR-49 — Motion Graphics & Remotion Studio
- **Module:** Native Video Editor, Audio & Motion
- **Page Title:** Motion Graphics & Remotion Studio
- **Type:** Main Page
- **Parent Page:** SCR-04 (`/dashboard`)
- **Purpose:** Configure and preview Remotion compositions, animated captions, product callouts, and brand intros/outros.
- **Functionality:** Remotion composition browser, animated caption & word-highlighting customizer, animated text & zoom effect presets, product callout builder, brand intro/outro configurator, trigger Remotion background render job.
- **Suggested Route:** `/motion`
- **Implementation Phase:** Phase 13 (P13-T13–T24)
- **Status:** `Missing`

### SCR-50 — Editing Toolkit
- **Module:** Native Video Editor, Audio & Motion
- **Page Title:** Clipflow - Creator Studio Editing Toolkit
- **Type:** Main Page (Preserved)
- **Parent Page:** SCR-04 (`/dashboard`)
- **Purpose:** Quick-access creator utilities, LUTs, caption presets, aspect-ratio calculators, and shortcut references.
- **Functionality:** Utility cards, preset previews, apply-to-project actions.
- **Suggested Route:** `/toolkit`
- **Implementation Phase:** Phase 12 / Phase 13 (Preserved)
- **Status:** `Existing` (Stitch ID: `9e3406f549e242c2af3050edde7e7239`)

---

## 12. Templates & Exports — Phase 14 (4 Screens)

### SCR-51 — Template Library
- **Module:** Templates & Exports
- **Page Title:** Template Library
- **Type:** Main Page
- **Parent Page:** SCR-04 (`/dashboard`)
- **Purpose:** Browse and apply reusable production templates across studios.
- **Functionality:** Category tabs (Caption, Clipping, UGC, Storyboard, Brand, Motion), search & workspace filter, template preview cards, "Use Template" launcher, "Create Template" CTA.
- **Child Pages:** Child: SCR-52 (`/templates/[templateId]`).
- **Suggested Route:** `/templates`
- **Implementation Phase:** Phase 14 (P14-T01–T07)
- **Status:** `Missing`

### SCR-52 — Template Editor & Versioning
- **Module:** Templates & Exports
- **Page Title:** Template Editor & Versioning
- **Type:** Detail View / Form Page
- **Parent Page:** SCR-51 (`/templates`)
- **Purpose:** Create, edit, and version reusable template configurations.
- **Functionality:** Template metadata & JSON/visual configuration editor, version history list, publish/deprecate version.
- **Suggested Route:** `/templates/[templateId]` (and `/templates/new`)
- **Implementation Phase:** Phase 14 (P14-T01, P14-T08)
- **Status:** `Missing`

### SCR-53 — Exports & Render Queue
- **Module:** Templates & Exports
- **Page Title:** Exports & Render Queue
- **Type:** Main Page
- **Parent Page:** SCR-04 (`/dashboard`)
- **Purpose:** Manage render jobs, configure export presets, and batch-download completed videos.
- **Functionality:** Export configuration panel (MP4, 9:16, 1080×1920, 30 FPS, H.264, AAC 48 kHz), active/completed render queue, bulk select & bulk export download.
- **Child Pages:** Child: SCR-54 (`/exports/[exportId]`).
- **Suggested Route:** `/exports`
- **Implementation Phase:** Phase 14 (P14-T09–T11, P14-T15)
- **Status:** `Missing`

### SCR-54 — Export Package Review & Download
- **Module:** Templates & Exports
- **Page Title:** Export Package Review & Download
- **Type:** Detail View
- **Parent Page:** SCR-53 (`/exports`)
- **Purpose:** Validate output video quality and download individual or complete export packages.
- **Functionality:** Final video playback review, automated output quality validation checklist, downloadable package manifest (`final_video.mp4`, `cover.jpg`, `subtitles.srt`, `subtitles.vtt`, `transcript.json`, `caption.txt`, `hashtags.txt`, `seo_keywords.txt`, `export_metadata.json`), "Send to Publish Composer" CTA.
- **Suggested Route:** `/exports/[exportId]`
- **Implementation Phase:** Phase 14 (P14-T12–T14, P14-T16)
- **Status:** `Missing`

---

## 13. Campaign Discovery & Submissions — Phase 15 (7 Screens)

### SCR-55 — Campaign Explorer
- **Module:** Campaign Discovery & Submissions
- **Page Title:** Clipflow - Creator Studio Campaign Explorer
- **Type:** Main Page
- **Parent Page:** SCR-04 (`/dashboard`)
- **Purpose:** Discover active clipping and UGC earning campaigns from Whop, Content Rewards, and manual entries.
- **Functionality:** Filter by payout, platform, niche, and deadline; AI campaign recommendations; bookmark toggle; deduplicated campaign cards.
- **Child Pages:** SCR-56, SCR-57, SCR-58, SCR-59.
- **Suggested Route:** `/campaigns`
- **Implementation Phase:** Phase 15 (P15-T01–T13)
- **Status:** `Existing` (Stitch ID: `a61a5ca7c96a4ead8ca87fa367ebaa15`)

### SCR-56 — Campaign Details
- **Module:** Campaign Discovery & Submissions
- **Page Title:** Clipflow - Creator Studio Campaign Details
- **Type:** Detail View
- **Parent Page:** SCR-55 (`/campaigns`)
- **Purpose:** Inspect campaign rules, payout structure, authorized source media, and deadlines.
- **Functionality:** Payout/CPM breakdown, eligibility rules, authorized source links, deadline countdown, "Create Project" & "Submit Clip" CTAs.
- **Suggested Route:** `/campaigns/[id]`
- **Implementation Phase:** Phase 15 (P15-T08–T10, P15-T14)
- **Status:** `Existing` (Stitch ID: `32ad112adb554a2f8766a65c9f3c5ff2`)

### SCR-57 — Saved Campaigns
- **Module:** Campaign Discovery & Submissions
- **Page Title:** Clipflow - Creator Studio Saved Campaigns
- **Type:** Subpage
- **Parent Page:** SCR-55 (`/campaigns`)
- **Purpose:** Track bookmarked campaigns, availability status, and approaching deadlines.
- **Functionality:** Saved campaigns table, availability badges, quick project launch, remove bookmark.
- **Suggested Route:** `/campaigns/saved`
- **Implementation Phase:** Phase 15 (P15-T08, P15-T10)
- **Status:** `Existing` (Stitch ID: `d26729394c15427294c0bb46c1aef6f0`)

### SCR-58 — Add & Import Campaign
- **Module:** Campaign Discovery & Submissions
- **Page Title:** Clipflow - Creator Studio Add & Import Campaign
- **Type:** Subpage (Creation Form)
- **Parent Page:** SCR-55 (`/campaigns`)
- **Purpose:** Manually add a campaign or import from supported campaign URLs.
- **Functionality:** Manual campaign form + validated external URL import (SSRF/domain-protected).
- **Suggested Route:** `/campaigns/new`
- **Implementation Phase:** Phase 15 (P15-T05–T06) & Phase 01 (P01-T12)
- **Status:** `Existing` (Stitch ID: `ea6ead83993f48609d680fcd51f23920`)

### SCR-59 — Campaign Updates & Source Status
- **Module:** Campaign Discovery & Submissions
- **Page Title:** Clipflow - Creator Studio Campaign Updates & Source Status
- **Type:** Subpage
- **Parent Page:** SCR-55 (`/campaigns`)
- **Purpose:** Monitor daily campaign sync health (Whop, Content Rewards) and recent updates.
- **Functionality:** Source health status table, last sync timestamp, manual sync trigger, deduplication/error log.
- **Suggested Route:** `/campaigns/sources`
- **Implementation Phase:** Phase 15 (P15-T03, P15-T11–T12)
- **Status:** `Existing` (Stitch ID: `a1a101cbe88541e6930799541a7c9ff8`)

### SCR-60 — Submissions Tracker
- **Module:** Campaign Discovery & Submissions
- **Page Title:** Clipflow - Creator Studio Submissions Tracker
- **Type:** Main Page
- **Parent Page:** SCR-55 (`/campaigns`)
- **Purpose:** Track all submitted clips/videos, approval statuses, and duplicate-submission safeguards.
- **Functionality:** Submissions table with status filters (Pending, Approved, Rejected, Paid), linked campaign & project, submit entry modal, duplicate check.
- **Suggested Route:** `/submissions`
- **Implementation Phase:** Phase 15 (P15-T16) & Phase 01 (P01-T07–T08)
- **Status:** `Existing` (Stitch ID: `3964744f420b4d5db3c70ed9dbc2c043`)

### SCR-61 — Submission Details & Performance
- **Module:** Campaign Discovery & Submissions
- **Page Title:** Clipflow - Creator Studio Submission Details & Performance
- **Type:** Detail View
- **Parent Page:** SCR-60 (`/submissions`)
- **Purpose:** View a submission's payout verification, platform post link, and view/engagement metrics.
- **Functionality:** Submission metadata, verified vs estimated payout, performance chart, approval audit trail.
- **Suggested Route:** `/submissions/[id]`
- **Implementation Phase:** Phase 15 (P15-T16) & Phase 21
- **Status:** `Existing` (Stitch ID: `e47b453118024d27bf65beebbac202c4`)

---

## 14. Trend Research, AI Intelligence & Affiliates — Phase 07, 16, 17 (6 Screens)

### SCR-62 — Trend Discovery
- **Module:** Trend Research, AI Intelligence & Affiliates
- **Page Title:** Clipflow - Creator Studio Trend Discovery
- **Type:** Main Page
- **Parent Page:** SCR-04 (`/dashboard`)
- **Purpose:** Discover rising content opportunities across YouTube, Instagram research, and manual Google Trends inputs.
- **Functionality:** Niche category filters, platform tabs, observed engagement metrics table, daily sync indicator, AI trend summary.
- **Child Pages:** Child: SCR-63 (`/trends/[id]`).
- **Suggested Route:** `/trends`
- **Implementation Phase:** Phase 16 (P16-T01–T09, P16-T11)
- **Status:** `Existing` (Stitch ID: `76603076aaa14619ac9b1c2f9439e2a4`)

### SCR-63 — Trend Details & Studio Launcher
- **Module:** Trend Research, AI Intelligence & Affiliates
- **Page Title:** Trend Details & Studio Launcher
- **Type:** Detail View
- **Parent Page:** SCR-62 (`/trends`)
- **Purpose:** Inspect historical trend trajectory, competitor references, AI recommendations, and launch a studio project directly.
- **Functionality:** Historical trend chart, competitor reference videos, AI content recommendations, one-click "Create Clipping / UGC / AI Video / Reference Project" launcher.
- **Suggested Route:** `/trends/[id]`
- **Implementation Phase:** Phase 16 (P16-T05, P16-T07–T12)
- **Status:** `Missing`

### SCR-64 — AI Production Assistant
- **Module:** Trend Research, AI Intelligence & Affiliates
- **Page Title:** Clipflow - Creator Studio AI Production Assistant
- **Type:** Main Page
- **Parent Page:** SCR-04 (`/dashboard`)
- **Purpose:** Centralized AI workspace for scripts, hooks, captions, storyboards, and multimodal analysis with cost controls.
- **Functionality:** Task selector, provider routing indicator (GPT / Gemini), pre-run cost estimation & budget approval gate, structured JSON/markdown output viewer, apply-to-project actions.
- **Child Pages / Dialogs:** Child: SCR-65 (`/ai-assistant/prompts`); Cost Approval Dialog.
- **Suggested Route:** `/ai-assistant`
- **Implementation Phase:** Phase 07 (P07-T08–T18)
- **Status:** `Needs Redesign` (Stitch ID: `ee3170b32102429fb1389a33705c037a`)

### SCR-65 — AI Prompt Templates, Routing & History
- **Module:** Trend Research, AI Intelligence & Affiliates
- **Page Title:** AI Prompt Templates, Routing & History
- **Type:** Subpage
- **Parent Page:** SCR-64 (`/ai-assistant`)
- **Purpose:** Manage versioned prompt templates, task-specific provider routing, and generation audit history.
- **Functionality:** Versioned prompt template editor, task-to-provider routing table, generation history log with token usage, cost, JSON validation status, and fallback events.
- **Suggested Route:** `/ai-assistant/prompts`
- **Implementation Phase:** Phase 07 (P07-T09–T17)
- **Status:** `Missing`

### SCR-66 — Affiliate Product Discovery
- **Module:** Trend Research, AI Intelligence & Affiliates
- **Page Title:** Affiliate Product Discovery
- **Type:** Main Page
- **Parent Page:** SCR-04 (`/dashboard`)
- **Purpose:** Discover and manage affiliate products (Cuelinks and manual entries) for UGC promotion videos.
- **Functionality:** Product search & niche filters, commission rate badges, manual product entry form, affiliate link manager, "Create UGC Project" CTA.
- **Child Pages / Forms:** Child: SCR-67 (`/affiliates/tracking`); Manual Product Entry Drawer.
- **Suggested Route:** `/affiliates`
- **Implementation Phase:** Phase 17 (P17-T01–T09)
- **Status:** `Missing`

### SCR-67 — Affiliate Link Tracking & Conversions
- **Module:** Trend Research, AI Intelligence & Affiliates
- **Page Title:** Affiliate Link Tracking & Conversions
- **Type:** Subpage
- **Parent Page:** SCR-66 (`/affiliates`)
- **Purpose:** Track affiliate video links, conversions, and commission sync into Finance.
- **Functionality:** Affiliate content & link table, conversion metrics, commission sync trigger, link to Finance ledger.
- **Suggested Route:** `/affiliates/tracking`
- **Implementation Phase:** Phase 17 (P17-T10–T13)
- **Status:** `Missing`

---

## 15. Finance & Cost Management — Phase 18 (4 Screens)

### SCR-68 — Finance Overview & Net Profit
- **Module:** Finance & Cost Management
- **Page Title:** Finance Overview & Net Profit
- **Type:** Main Page
- **Parent Page:** SCR-04 (`/dashboard`)
- **Purpose:** Track verified vs estimated revenue, expenses, and true net profit.
- **Functionality:** Net Profit breakdown (`Verified Revenue − Production Expenses − Allocated Subscriptions − Other Costs`), separate Verified vs Estimated earnings cards, campaign & affiliate earnings summary, payment status badges.
- **Child Pages / Tabs:** Child: SCR-69, SCR-70, SCR-71; Tabs: Overview, Campaign Earnings, Affiliate Earnings.
- **Suggested Route:** `/finance`
- **Implementation Phase:** Phase 18 (P18-T01, P18-T15–T19)
- **Status:** `Missing`

### SCR-69 — Expenses & Subscriptions Ledger
- **Module:** Finance & Cost Management
- **Page Title:** Expenses & Subscriptions Ledger
- **Type:** Subpage
- **Parent Page:** SCR-68 (`/finance`)
- **Purpose:** Record production expenses, allocate subscription costs, and audit all financial transactions.
- **Functionality:** Transaction ledger table, add expense form, subscription tracker & workspace allocation, financial audit history log.
- **Forms / Dialogs:** Add Expense Modal; Add/Edit Subscription Modal.
- **Suggested Route:** `/finance/expenses`
- **Implementation Phase:** Phase 18 (P18-T02–T04, P18-T20)
- **Status:** `Missing`

### SCR-70 — AI Budgets & Provider Pricing
- **Module:** Finance & Cost Management
- **Page Title:** AI Budgets & Provider Pricing
- **Type:** Subpage
- **Parent Page:** SCR-68 (`/finance`)
- **Purpose:** Configure hard spending limits, inspect provider pricing, and monitor AI token/credit consumption.
- **Functionality:** Global, workspace, and project budget caps; provider pricing registry table; AI usage & credit tracking charts; active atomic budget reservations.
- **Forms:** Budget Cap Configuration Form.
- **Suggested Route:** `/finance/budgets`
- **Implementation Phase:** Phase 18 (P18-T05–T11, P18-T14)
- **Status:** `Missing`

### SCR-71 — Paid Operation Approvals & Reconciliation
- **Module:** Finance & Cost Management
- **Page Title:** Paid Operation Approvals & Reconciliation
- **Type:** Subpage
- **Parent Page:** SCR-68 (`/finance`)
- **Purpose:** Review pending paid AI/generation requests and reconcile estimated vs actual external charges.
- **Functionality:** Pending approval queue (approve/reject paid jobs), duplicate-charge prevention log, actual vs estimated cost reconciliation table.
- **Suggested Route:** `/finance/approvals`
- **Implementation Phase:** Phase 18 (P18-T12–T13)
- **Status:** `Missing`

---

## 16. Social Media & Publishing — Phase 19 & 20 (5 Screens)

### SCR-72 — Social Accounts & Channels
- **Module:** Social Media & Publishing
- **Page Title:** Social Accounts & Channels
- **Type:** Main Page
- **Parent Page:** SCR-04 (`/dashboard`)
- **Purpose:** Connect and manage multiple YouTube and Instagram accounts assigned to brand workspaces.
- **Functionality:** Google/YouTube OAuth & Instagram OAuth connect flows, connected account cards, workspace assignment selector, token/account health monitoring, disconnect confirmation.
- **Child Pages / Dialogs:** Child: SCR-73 (`/social-accounts/[accountId]`); Disconnect Confirmation Modal.
- **Suggested Route:** `/social-accounts`
- **Implementation Phase:** Phase 19 (P19-T01–T11)
- **Status:** `Missing`

### SCR-73 — Social Account Settings & Permissions
- **Module:** Social Media & Publishing
- **Page Title:** Social Account Settings & Permissions
- **Type:** Detail View
- **Parent Page:** SCR-72 (`/social-accounts`)
- **Purpose:** Validate OAuth permissions and configure account-specific default publishing metadata.
- **Functionality:** Permission scope validator, token refresh status, default hashtags/disclosure/privacy settings, assigned workspace link.
- **Suggested Route:** `/social-accounts/[accountId]`
- **Implementation Phase:** Phase 19 (P19-T12–T13)
- **Status:** `Missing`

### SCR-74 — Publishing Calendar & Deadlines
- **Module:** Social Media & Publishing
- **Page Title:** Clipflow - Creator Studio Calendar & Deadlines
- **Type:** Main Page
- **Parent Page:** SCR-04 (`/dashboard`)
- **Purpose:** Unified calendar displaying scheduled social posts and campaign submission deadlines.
- **Functionality:** Month/week/day calendar grid, color-coded YouTube/Instagram scheduled posts & campaign deadlines, timezone display, click-to-edit/reschedule, "Schedule Post" CTA.
- **Child Pages:** Child: SCR-75 (`/publish/new`), SCR-76 (`/publish/history`).
- **Suggested Route:** `/calendar`
- **Implementation Phase:** Phase 20 (P20-T09–T11) & Phase 15
- **Status:** `Needs Redesign` (Stitch ID: `e1f2351afdb24399beb3ec6caf0ebb50` — replace broken 7-item sidebar & `v2.4` branding with canonical navigation and Phase 20 scheduling)

### SCR-75 — Publish & Schedule Composer
- **Module:** Social Media & Publishing
- **Page Title:** Publish & Schedule Composer
- **Type:** Workflow Page (Creation Form)
- **Parent Page:** SCR-74 (`/calendar`)
- **Purpose:** Configure, preview, approve, and publish/schedule an exported video to a connected social account.
- **Functionality:** Select final export, select social account, platform-specific validation, caption/title/hashtags editor, live platform preview, publish now vs schedule with timezone & missed-schedule policy, explicit user approval gate, manual publishing fallback package.
- **Dialogs:** Final User Publishing Approval Modal.
- **Suggested Route:** `/publish/new`
- **Implementation Phase:** Phase 20 (P20-T01–T08, P20-T10–T12, P20-T17)
- **Status:** `Missing`

### SCR-76 — Publication History, Queue & Retries
- **Module:** Social Media & Publishing
- **Page Title:** Publication History, Queue & Retries
- **Type:** Subpage
- **Parent Page:** SCR-74 (`/calendar`)
- **Purpose:** Track persistent publishing jobs, retries, external platform post IDs, and duplicate-publication prevention.
- **Functionality:** Publishing job queue & history table, external status reconciliation badges, retry failed upload button, platform post ID links.
- **Suggested Route:** `/publish/history`
- **Implementation Phase:** Phase 20 (P20-T13–T16)
- **Status:** `Missing`

---

## 17. Analytics & Recommendations — Phase 21 (3 Screens)

### SCR-77 — Content Performance Dashboard
- **Module:** Analytics & Recommendations
- **Page Title:** Content Performance Dashboard
- **Type:** Main Page
- **Parent Page:** SCR-04 (`/dashboard`)
- **Purpose:** Measure cross-platform YouTube & Instagram video performance and correlate views with revenue.
- **Functionality:** KPI summary cards (Views, Watch Time, Engagement Rate, Verified Revenue), historical performance charts, video-level stats table, scheduled analytics sync status.
- **Child Pages / Tabs:** Child: SCR-78 (`/analytics/compare`), SCR-79 (`/analytics/recommendations`); Platform Filter Tabs (All, YouTube, Instagram).
- **Suggested Route:** `/analytics`
- **Implementation Phase:** Phase 21 (P21-T01–T06, P21-T09–T11)
- **Status:** `Missing`

### SCR-78 — Workspace & Project Comparison
- **Module:** Analytics & Recommendations
- **Page Title:** Workspace & Project Comparison
- **Type:** Subpage
- **Parent Page:** SCR-77 (`/analytics`)
- **Purpose:** Compare content performance and ROI across brand workspaces and individual projects.
- **Functionality:** Side-by-side workspace & project comparison charts, top-performing formats/hooks breakdown, revenue-per-project comparison.
- **Suggested Route:** `/analytics/compare`
- **Implementation Phase:** Phase 21 (P21-T07–T08)
- **Status:** `Missing`

### SCR-79 — AI Performance Insights & Recommendations
- **Module:** Analytics & Recommendations
- **Page Title:** AI Performance Insights & Recommendations
- **Type:** Subpage
- **Parent Page:** SCR-77 (`/analytics`)
- **Purpose:** Turn real analytics patterns into actionable AI content improvement recommendations.
- **Functionality:** AI-identified winning patterns (hooks, durations, posting times), actionable improvement recommendations with "Apply to New Project" CTA, recommendation history & outcome tracking.
- **Suggested Route:** `/analytics/recommendations`
- **Implementation Phase:** Phase 21 (P21-T12–T14)
- **Status:** `Missing`

---

## 18. Learning Hub — Preserved Feature (2 Screens)

### SCR-80 — Learning Hub
- **Module:** Learning Hub (Preserved)
- **Page Title:** Clipflow - Creator Studio Learning Hub
- **Type:** Main Page
- **Parent Page:** SCR-04 (`/dashboard`)
- **Purpose:** Preserve creator education covering clipping, UGC, editing, and platform growth.
- **Functionality:** Learning tracks, course/module cards, progress bars, category filters, search.
- **Child Pages:** Child: SCR-81 (`/learning/[id]`).
- **Suggested Route:** `/learning`
- **Implementation Phase:** Phase 22 (Preserved existing feature)
- **Status:** `Existing` (Stitch ID: `f897e533cbbe4e889ed892cfdb677d24`)

### SCR-81 — Lesson Details & Learning Path
- **Module:** Learning Hub (Preserved)
- **Page Title:** Clipflow - Creator Studio Lesson Details & Learning Path
- **Type:** Detail View
- **Parent Page:** SCR-80 (`/learning`)
- **Purpose:** Deliver structured lesson content, checklists, and next-lesson progression.
- **Functionality:** Lesson viewer, step-by-step path sidebar, completion toggle, related studio tool links.
- **Suggested Route:** `/learning/[id]`
- **Implementation Phase:** Phase 22 (Preserved existing feature)
- **Status:** `Existing` (Stitch ID: `5ad2e4f1e6ae4181ad4047b1a300c590`)

---

## Reusable Components & Global UI States (Not Standalone Screens)

### Reusable Components
- **App Shell:** Fixed `240px` (`w-60`) left navigation rail + `64px` (`h-16`) sticky glass top header with global search (`⌘K`), workspace switcher, active job indicator, and notification bell.
- **Media Player & Range Streamer:** Unified HTML5/Range-request player supporting 9:16 and 16:9 aspect locks, timecode scrubber (`tabular-nums`), and frame-step controls.
- **Cost Estimation & Human Approval Gate Modal:** Reusable confirmation dialog triggered before any paid AI generation or external publishing action, showing estimated tokens/cost and remaining workspace budget.
- **Asset Picker Drawer:** Reusable slide-over drawer for attaching existing library assets to projects, storyboard scenes, or editor tracks.
- **Studio Stepper Header:** Reusable 3-to-5 step progress bar shared by Clipping Studio, UGC Studio, AI Video Studio, and Reference Studio.
- **Status Pills & Badges:** Standardized pills for project lifecycle, background jobs, campaign availability, submission payouts, and publishing states.

### Global UI States (Required Across All Modules per Phase 22)
- **Loading / Skeleton States:** Shimmer skeletons matching card, table, and player layouts.
- **Empty States:** Contextual zero-data states with primary creation/upload CTAs.
- **Error & Retry States:** Non-blocking inline error banners and full-page fallback states with retry actions.
- **Protected Action / Confirmation Dialogs:** Delete-in-use warnings, archive confirmations, and OAuth disconnect prompts.
