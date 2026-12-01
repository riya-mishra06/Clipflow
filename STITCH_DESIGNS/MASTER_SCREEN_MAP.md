# Clipflow Creator Studio — Master Screen Map (`MASTER_SCREEN_MAP.md`)

**Stitch Project:** `projects/7193177268084455593`  
**Design System:** Studio Obsidian (`assets/2fe3273bd7cf42dca6c8ce0d826f87f9`)  
**Canonical Screens Exported:** **81 / 81** (all 23 non-canonical duplicate & outdated screens excluded)  
**Per-Screen Artifacts:** `screen.html` (Original HTML source), `screenshot.png` (PNG capture), `metadata.json` (Screen ID, title, route, parent reference, dimensions)  

---

## 01 Auth And Account (3 screens)

| Inv ID | Title | Route | Parent Screen | Stitch ID | Local Folder |
|---|---|---|---|---|---|
| SCR-01 | Clipflow - Creator Studio Login | `/login` | None (Public Auth) | `fe65dff7cf79430495713e450ac2a356` | [01_auth_and_account/SCR-01_creator_studio_login](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/01_auth_and_account/SCR-01_creator_studio_login) |
| SCR-02 | Clipflow - Creator Studio Register | `/register` | SCR-01 (`/login`) | `50c1d58ae74e4f668002cf158a287ca7` | [01_auth_and_account/SCR-02_creator_studio_register](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/01_auth_and_account/SCR-02_creator_studio_register) |
| SCR-03 | Clipflow - Creator Studio Forgot & Reset Password | `/forgot-password` | SCR-01 (`/login`) | `988b733da9314e16ae71934b89fd677a` | [01_auth_and_account/SCR-03_forgot_reset_password](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/01_auth_and_account/SCR-03_forgot_reset_password) |

## 02 Dashboard And Workspaces (4 screens)

| Inv ID | Title | Route | Parent Screen | Stitch ID | Local Folder |
|---|---|---|---|---|---|
| SCR-04 | Clipflow - Creator Studio Dashboard (Redesigned) | `/dashboard` | None (App Home) | `2fa1b5460730489f8f9284c358b0fcd0` | [02_dashboard_and_workspaces/SCR-04_creator_studio_dashboard](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/02_dashboard_and_workspaces/SCR-04_creator_studio_dashboard) |
| SCR-05 | Clipflow - Creator Studio Workspaces (Studio Obsidian) | `/workspaces` | SCR-04 (`/dashboard`) | `be5e9cf21ac34727a8a397544fa7dd73` | [02_dashboard_and_workspaces/SCR-05_workspaces_directory](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/02_dashboard_and_workspaces/SCR-05_workspaces_directory) |
| SCR-06 | Clipflow - Creator Studio Workspace Detail & Edit (Studio Obsidian) | `/workspaces/[workspaceId]` | SCR-05 (`/workspaces`) | `07987a385efa42dbbefbccb8d3abaf71` | [02_dashboard_and_workspaces/SCR-06_workspace_detail_create_edit](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/02_dashboard_and_workspaces/SCR-06_workspace_detail_create_edit) |
| SCR-07 | Clipflow - Creator Studio Workspace Brand Kit & Defaults (Studio Obsidian) | `/workspaces/[workspaceId]/brand` | SCR-06 (`/workspaces/[workspaceId]`) | `637d57da86044e13a1589c1d0803d98d` | [02_dashboard_and_workspaces/SCR-07_workspace_brand_kit_defaults](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/02_dashboard_and_workspaces/SCR-07_workspace_brand_kit_defaults) |

## 03 Projects And Workspaces (7 screens)

| Inv ID | Title | Route | Parent Screen | Stitch ID | Local Folder |
|---|---|---|---|---|---|
| SCR-08 | Clipflow - Creator Studio Projects (Studio Obsidian) | `/projects` | SCR-04 (`/dashboard`) | `091ace0e1ab94406876dae6b15371bfa` | [03_projects_and_workspaces/SCR-08_projects_directory](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/03_projects_and_workspaces/SCR-08_projects_directory) |
| SCR-09 | Clipflow - Creator Studio Create New Project (Studio Obsidian) | `/projects/new` | SCR-08 (`/projects`) | `9f17d252553a4d68934b52bc16319dc3` | [03_projects_and_workspaces/SCR-09_create_new_project](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/03_projects_and_workspaces/SCR-09_create_new_project) |
| SCR-10 | Clipflow - Creator Studio Project Overview (Studio Obsidian) | `/projects/[id]` | SCR-08 (`/projects`) | `b858de12944540aab233bee9fe991520` | [03_projects_and_workspaces/SCR-10_project_overview](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/03_projects_and_workspaces/SCR-10_project_overview) |
| SCR-11 | Clipflow - Creator Studio Content Planning | `/projects/[id]/planning` | SCR-10 (`/projects/[id]`) | `ed9b29f831b54f29912d44419e8fc3dc` | [03_projects_and_workspaces/SCR-11_content_planning](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/03_projects_and_workspaces/SCR-11_content_planning) |
| SCR-12 | Clipflow - Creator Studio Project Tasks & Checklist | `/projects/[id]/tasks` | SCR-10 (`/projects/[id]`) | `7e76e526abc149bdb4e0652be8774811` | [03_projects_and_workspaces/SCR-12_project_tasks_checklist](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/03_projects_and_workspaces/SCR-12_project_tasks_checklist) |
| SCR-13 | Clipflow - Creator Studio Drafts & Revisions | `/projects/[id]/drafts` | SCR-10 (`/projects/[id]`) | `5af561465eba4d708ff41c96c964c347` | [03_projects_and_workspaces/SCR-13_drafts_revisions](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/03_projects_and_workspaces/SCR-13_drafts_revisions) |
| SCR-14 | Clipflow - Creator Studio Project Activity & Archive History (Studio Obsidian) | `/projects/[id]/activity` | SCR-10 (`/projects/[id]`) | `18aa2cda60964188bdbc881d9e99541d` | [03_projects_and_workspaces/SCR-14_project_activity_archive_history](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/03_projects_and_workspaces/SCR-14_project_activity_archive_history) |

## 04 Media Storage And Assets (5 screens)

| Inv ID | Title | Route | Parent Screen | Stitch ID | Local Folder |
|---|---|---|---|---|---|
| SCR-15 | Clipflow - Creator Studio Asset Library (Studio Obsidian) | `/assets` | SCR-04 (`/dashboard`) | `04820950c8b749729310b7f58cd41221` | [04_media_storage_and_assets/SCR-15_asset_library](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/04_media_storage_and_assets/SCR-15_asset_library) |
| SCR-16 | Clipflow - Creator Studio Asset Details & Preview (Studio Obsidian) | `/assets/[id]` | SCR-15 (`/assets`) | `066559a0ee114779b59fadc683f29987` | [04_media_storage_and_assets/SCR-16_asset_details_preview](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/04_media_storage_and_assets/SCR-16_asset_details_preview) |
| SCR-17 | Clipflow - Creator Studio Upload & Add Assets | `/assets/upload` | SCR-15 (`/assets`) | `d1e1082c5978427da6150e73ef51c034` | [04_media_storage_and_assets/SCR-17_upload_add_assets](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/04_media_storage_and_assets/SCR-17_upload_add_assets) |
| SCR-18 | Clipflow - Creator Studio Storage & Disk Space Monitor (Studio Obsidian) | `/assets/storage` | SCR-15 (`/assets`) | `ad193c95e04940249348508134a42250` | [04_media_storage_and_assets/SCR-18_storage_disk_space_monitor](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/04_media_storage_and_assets/SCR-18_storage_disk_space_monitor) |
| SCR-19 | Clipflow - Creator Studio Media Backup & Restoration (Studio Obsidian) | `/assets/backups` | SCR-18 (`/assets/storage`) | `2a20ac4cfb38493c8ffac1b278117038` | [04_media_storage_and_assets/SCR-19_media_backup_restoration](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/04_media_storage_and_assets/SCR-19_media_backup_restoration) |

## 05 Background Jobs And Operations (4 screens)

| Inv ID | Title | Route | Parent Screen | Stitch ID | Local Folder |
|---|---|---|---|---|---|
| SCR-20 | Clipflow - Creator Studio Background Jobs (Studio Obsidian) | `/jobs` | SCR-04 (`/dashboard`) | `8dc01a6ca5534e928eb2810fc1169975` | [05_background_jobs_and_operations/SCR-20_background_jobs_queue](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/05_background_jobs_and_operations/SCR-20_background_jobs_queue) |
| SCR-21 | Clipflow - Creator Studio Job Details & Execution Logs (Studio Obsidian) | `/jobs/[jobId]` | SCR-20 (`/jobs`) | `5ae2b7d851c3406887c8c2d9057f839b` | [05_background_jobs_and_operations/SCR-21_job_details_execution_logs](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/05_background_jobs_and_operations/SCR-21_job_details_execution_logs) |
| SCR-22 | Clipflow - Creator Studio Notification Center (Studio Obsidian) | `/notifications` | SCR-04 (`/dashboard`) | `9149b068a34a400395fe97bb8481d466` | [05_background_jobs_and_operations/SCR-22_notification_center](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/05_background_jobs_and_operations/SCR-22_notification_center) |
| SCR-23 | Clipflow - Creator Studio Settings & Studio Diagnostics (Studio Obsidian) | `/settings` | SCR-04 (`/dashboard`) | `50bb68139553408b8dd6e86a796115d1` | [05_background_jobs_and_operations/SCR-23_account_security_studio_settings](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/05_background_jobs_and_operations/SCR-23_account_security_studio_settings) |

## 06 Clipping Studio (5 screens)

| Inv ID | Title | Route | Parent Screen | Stitch ID | Local Folder |
|---|---|---|---|---|---|
| SCR-24 | Clipflow - Creator Studio Clipping Studio: Source Setup & Metadata (Studio Obsidian) | `/studio/clipping/[projectId]` | SCR-10 (`/projects/[id]`) | `361923054fd347cb8ff72c4825d6fa6e` | [06_clipping_studio/SCR-24_clipping_studio_source_setup_metadata](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/06_clipping_studio/SCR-24_clipping_studio_source_setup_metadata) |
| SCR-25 | Clipflow - Creator Studio Clipping Studio: Transcription & Transcript (Studio Obsidian) | `/studio/clipping/[projectId]/transcript` | SCR-24 (`/studio/clipping/[projectId]`) | `27017c369a8d4d3da373d528e5404ad3` | [06_clipping_studio/SCR-25_clipping_studio_transcription_transcript](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/06_clipping_studio/SCR-25_clipping_studio_transcription_transcript) |
| SCR-26 | Clipflow - Creator Studio Clipping Studio: Moment Selection (Studio Obsidian) | `/studio/clipping/[projectId]/moments` | SCR-24 (`/studio/clipping/[projectId]`) | `6e74bc254f6440bebe35e986b3760a12` | [06_clipping_studio/SCR-26_clipping_studio_moment_selection](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/06_clipping_studio/SCR-26_clipping_studio_moment_selection) |
| SCR-27 | Clipflow - Creator Studio Clipping Studio: Style & Branding (Studio Obsidian) | `/studio/clipping/[projectId]/style` | SCR-24 (`/studio/clipping/[projectId]`) | `a6a6baf62a3447b8af0380544f023651` | [06_clipping_studio/SCR-27_clipping_studio_vertical_styling_branding](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/06_clipping_studio/SCR-27_clipping_studio_vertical_styling_branding) |
| SCR-28 | Clipflow - Creator Studio Clipping Studio: Review & Export (Studio Obsidian) | `/studio/clipping/[projectId]/review` | SCR-24 (`/studio/clipping/[projectId]`) | `a63e5fb0d29c4f65b185ced9934e5f22` | [06_clipping_studio/SCR-28_clipping_studio_clip_review_bulk_export](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/06_clipping_studio/SCR-28_clipping_studio_clip_review_bulk_export) |

## 07 Storyboard Engine (4 screens)

| Inv ID | Title | Route | Parent Screen | Stitch ID | Local Folder |
|---|---|---|---|---|---|
| SCR-29 | Clipflow - Creator Studio Storyboard Editor (Studio Obsidian) | `/projects/[id]/storyboard` | SCR-10 (`/projects/[id]`) | `e5757005a6bd4760a467a91badb35313` | [07_storyboard_engine/SCR-29_storyboard_editor](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/07_storyboard_engine/SCR-29_storyboard_editor) |
| SCR-30 | Clipflow - Creator Studio Scene Detail & Asset Assignment (Studio Obsidian) | `/projects/[id]/storyboard/scenes/[sceneId]` | SCR-29 (`/projects/[id]/storyboard`) | `7f137975cb1e496a896e9c5aefa98519` | [07_storyboard_engine/SCR-30_scene_detail_asset_assignment](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/07_storyboard_engine/SCR-30_scene_detail_asset_assignment) |
| SCR-31 | Clipflow - Creator Studio Storyboard Consistency Profiles (Studio Obsidian) | `/projects/[id]/storyboard/profiles` | SCR-29 (`/projects/[id]/storyboard`) | `1e10aae500d549c6a5b4e6f83a45ecc7` | [07_storyboard_engine/SCR-31_character_product_consistency_profiles](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/07_storyboard_engine/SCR-31_character_product_consistency_profiles) |
| SCR-32 | Clipflow - Creator Studio Storyboard Version History (Studio Obsidian) | `/projects/[id]/storyboard/versions` | SCR-29 (`/projects/[id]/storyboard`) | `da99ec57c6094e49a1d7ba158cee6617` | [07_storyboard_engine/SCR-32_storyboard_version_history](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/07_storyboard_engine/SCR-32_storyboard_version_history) |

## 08 Ugc Studio (5 screens)

| Inv ID | Title | Route | Parent Screen | Stitch ID | Local Folder |
|---|---|---|---|---|---|
| SCR-33 | Clipflow - Creator Studio UGC Studio: Product Brief & Image Upload (Studio Obsidian) | `/studio/ugc/[projectId]` | SCR-10 (`/projects/[id]`) | `b940ef2ced984adab96f01d1bb4804f8` | [08_ugc_studio/SCR-33_ugc_studio_product_brief_image_upload](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/08_ugc_studio/SCR-33_ugc_studio_product_brief_image_upload) |
| SCR-34 | Clipflow - Creator Studio UGC Studio: Concept & Script Generator (Studio Obsidian) | `/studio/ugc/[projectId]/script` | SCR-33 (`/studio/ugc/[projectId]`) | `eb914bb96872442383ce05f240ab8216` | [08_ugc_studio/SCR-34_ugc_studio_concept_script_generator](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/08_ugc_studio/SCR-34_ugc_studio_concept_script_generator) |
| SCR-35 | Clipflow - Creator Studio UGC Studio: Scene Prompts & Flow/Firefly Import (Studio Obsidian) | `/studio/ugc/[projectId]/generate` | SCR-33 (`/studio/ugc/[projectId]`) | `1b506fbc74ef493999594c8198ccdcc9` | [08_ugc_studio/SCR-35_ugc_studio_scene_prompts_flow_firefly_import](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/08_ugc_studio/SCR-35_ugc_studio_scene_prompts_flow_firefly_import) |
| SCR-36 | Clipflow - Creator Studio UGC Studio: Scene Review, Voiceover & Captions (Studio Obsidian) | `/studio/ugc/[projectId]/review` | SCR-33 (`/studio/ugc/[projectId]`) | `1aafd8e8a9fb4d3a86bbb1eb37f3bd37` | [08_ugc_studio/SCR-36_ugc_studio_scene_review_voiceover_captions](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/08_ugc_studio/SCR-36_ugc_studio_scene_review_voiceover_captions) |
| SCR-37 | Clipflow - Creator Studio UGC Studio: Final Assembly & Export (Studio Obsidian) | `/studio/ugc/[projectId]/export` | SCR-33 (`/studio/ugc/[projectId]`) | `c75f8f08937646a9bdee03f8446a13db` | [08_ugc_studio/SCR-37_ugc_studio_final_assembly_export](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/08_ugc_studio/SCR-37_ugc_studio_final_assembly_export) |

## 09 Ai Video Studio (4 screens)

| Inv ID | Title | Route | Parent Screen | Stitch ID | Local Folder |
|---|---|---|---|---|---|
| SCR-38 | Clipflow - Creator Studio AI Video Studio: Mode & Style Setup (Studio Obsidian) | `/studio/ai-video/[projectId]` | SCR-10 (`/projects/[id]`) | `318a1651e8344c36a429e022c7a62d7b` | [09_ai_video_studio/SCR-38_ai_video_studio_mode_style_setup](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/09_ai_video_studio/SCR-38_ai_video_studio_mode_style_setup) |
| SCR-39 | Clipflow - Creator Studio AI Video Studio: Storyboard & Scenes (Studio Obsidian) | `/studio/ai-video/[projectId]/scenes` | SCR-38 (`/studio/ai-video/[projectId]`) | `f674af7c299d4dd7b27cc1d63b9d3ef6` | [09_ai_video_studio/SCR-39_ai_video_studio_storyboard_scene_generation](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/09_ai_video_studio/SCR-39_ai_video_studio_storyboard_scene_generation) |
| SCR-40 | Clipflow - Creator Studio AI Video Studio: Transitions & Assembly (Studio Obsidian) | `/studio/ai-video/[projectId]/assemble` | SCR-38 (`/studio/ai-video/[projectId]`) | `3fa05f9fc1be4396a76f0bd6659859a0` | [09_ai_video_studio/SCR-40_ai_video_studio_transitions_assembly](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/09_ai_video_studio/SCR-40_ai_video_studio_transitions_assembly) |
| SCR-41 | Clipflow - Creator Studio AI Video Studio: Preview & Export (Studio Obsidian) | `/studio/ai-video/[projectId]/export` | SCR-38 (`/studio/ai-video/[projectId]`) | `7823c125bddf45de9389f558c893e978` | [09_ai_video_studio/SCR-41_ai_video_studio_preview_export](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/09_ai_video_studio/SCR-41_ai_video_studio_preview_export) |

## 10 Reference Studio (4 screens)

| Inv ID | Title | Route | Parent Screen | Stitch ID | Local Folder |
|---|---|---|---|---|---|
| SCR-42 | Clipflow - Creator Studio Reference Library | `/reference-library` | SCR-04 (`/dashboard`) | `fdefddeee30f4ef0a67c3893dbabdb3e` | [10_reference_studio/SCR-42_reference_library](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/10_reference_studio/SCR-42_reference_library) |
| SCR-43 | Clipflow - Creator Studio Reference Studio: Media Upload & Extraction (Studio Obsidian) | `/studio/reference/[projectId]` | SCR-10 (`/projects/[id]`) | `a87bedaec80e415e8fd3222f38def301` | [10_reference_studio/SCR-43_reference_studio_media_upload_extraction](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/10_reference_studio/SCR-43_reference_studio_media_upload_extraction) |
| SCR-44 | Clipflow - Creator Studio Reference Studio: Style & Pacing Breakdown (Studio Obsidian) | `/studio/reference/[projectId]/analysis` | SCR-43 (`/studio/reference/[projectId]`) | `da1582c9404f481fb2c8058a04681131` | [10_reference_studio/SCR-44_reference_studio_style_pacing_breakdown](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/10_reference_studio/SCR-44_reference_studio_style_pacing_breakdown) |
| SCR-45 | Clipflow - Creator Studio Reference Studio: Original Concept & Remix (Studio Obsidian) | `/studio/reference/[projectId]/remix` | SCR-43 (`/studio/reference/[projectId]`) | `75f6668bf5f349218c2ef188b7d3364a` | [10_reference_studio/SCR-45_reference_studio_original_concept_remix](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/10_reference_studio/SCR-45_reference_studio_original_concept_remix) |

## 11 Native Video Editor Audio Motion (5 screens)

| Inv ID | Title | Route | Parent Screen | Stitch ID | Local Folder |
|---|---|---|---|---|---|
| SCR-46 | Clipflow - Creator Studio Native Video Editor (Studio Obsidian) | `/editor/[projectId]` | SCR-10 (`/projects/[id]`) | `2e1a7f963883422890b61738c9bc9e57` | [11_native_video_editor_audio_motion/SCR-46_native_video_editor](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/11_native_video_editor_audio_motion/SCR-46_native_video_editor) |
| SCR-47 | Clipflow - Creator Studio Editor Timeline Versions (Studio Obsidian) | `/editor/[projectId]/versions` | SCR-46 (`/editor/[projectId]`) | `f7b06b30ab36409aa0b7137fa280c2fa` | [11_native_video_editor_audio_motion/SCR-47_editor_timeline_versions](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/11_native_video_editor_audio_motion/SCR-47_editor_timeline_versions) |
| SCR-48 | Clipflow - Creator Studio Audio Library & Voiceover Studio (Studio Obsidian) | `/audio` | SCR-04 (`/dashboard`) | `457db602f3a64b428d7ac3a3482fa727` | [11_native_video_editor_audio_motion/SCR-48_audio_library_voiceover_studio](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/11_native_video_editor_audio_motion/SCR-48_audio_library_voiceover_studio) |
| SCR-49 | Clipflow - Creator Studio Motion Graphics & Remotion Studio (Studio Obsidian) | `/motion` | SCR-04 (`/dashboard`) | `305f9379a520438f8a9b1cac5c1da756` | [11_native_video_editor_audio_motion/SCR-49_motion_graphics_remotion_studio](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/11_native_video_editor_audio_motion/SCR-49_motion_graphics_remotion_studio) |
| SCR-50 | Clipflow - Creator Studio Editing Toolkit | `/toolkit` | SCR-04 (`/dashboard`) | `9e3406f549e242c2af3050edde7e7239` | [11_native_video_editor_audio_motion/SCR-50_editing_toolkit](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/11_native_video_editor_audio_motion/SCR-50_editing_toolkit) |

## 12 Templates And Exports (4 screens)

| Inv ID | Title | Route | Parent Screen | Stitch ID | Local Folder |
|---|---|---|---|---|---|
| SCR-51 | Clipflow - Creator Studio Template Library (Studio Obsidian) | `/templates` | SCR-04 (`/dashboard`) | `ba838de6b868489ca98a8eb9eef33504` | [12_templates_and_exports/SCR-51_template_library](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/12_templates_and_exports/SCR-51_template_library) |
| SCR-52 | Clipflow - Creator Studio Template Editor & Versioning (Studio Obsidian) | `/templates/[templateId]` | SCR-51 (`/templates`) | `643173536e8649f095a2218d0127437a` | [12_templates_and_exports/SCR-52_template_editor_versioning](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/12_templates_and_exports/SCR-52_template_editor_versioning) |
| SCR-53 | Clipflow - Creator Studio Exports & Render Queue (Studio Obsidian) | `/exports` | SCR-04 (`/dashboard`) | `e48b69568d9f440da410dd68268dccef` | [12_templates_and_exports/SCR-53_exports_render_queue](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/12_templates_and_exports/SCR-53_exports_render_queue) |
| SCR-54 | Clipflow - Creator Studio Export Package Review & Download (Studio Obsidian) | `/exports/[exportId]` | SCR-53 (`/exports`) | `a0122542bd1747d59bb170d82c213ea4` | [12_templates_and_exports/SCR-54_export_package_review_download](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/12_templates_and_exports/SCR-54_export_package_review_download) |

## 13 Campaign Discovery And Submissions (7 screens)

| Inv ID | Title | Route | Parent Screen | Stitch ID | Local Folder |
|---|---|---|---|---|---|
| SCR-55 | Clipflow - Creator Studio Campaign Explorer | `/campaigns` | SCR-04 (`/dashboard`) | `a61a5ca7c96a4ead8ca87fa367ebaa15` | [13_campaign_discovery_and_submissions/SCR-55_campaign_explorer](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/13_campaign_discovery_and_submissions/SCR-55_campaign_explorer) |
| SCR-56 | Clipflow - Creator Studio Campaign Details | `/campaigns/[id]` | SCR-55 (`/campaigns`) | `32ad112adb554a2f8766a65c9f3c5ff2` | [13_campaign_discovery_and_submissions/SCR-56_campaign_details](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/13_campaign_discovery_and_submissions/SCR-56_campaign_details) |
| SCR-57 | Clipflow - Creator Studio Saved Campaigns | `/campaigns/saved` | SCR-55 (`/campaigns`) | `d26729394c15427294c0bb46c1aef6f0` | [13_campaign_discovery_and_submissions/SCR-57_saved_campaigns](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/13_campaign_discovery_and_submissions/SCR-57_saved_campaigns) |
| SCR-58 | Clipflow - Creator Studio Add & Import Campaign | `/campaigns/new` | SCR-55 (`/campaigns`) | `ea6ead83993f48609d680fcd51f23920` | [13_campaign_discovery_and_submissions/SCR-58_add_import_campaign](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/13_campaign_discovery_and_submissions/SCR-58_add_import_campaign) |
| SCR-59 | Clipflow - Creator Studio Campaign Updates & Source Status | `/campaigns/sources` | SCR-55 (`/campaigns`) | `a1a101cbe88541e6930799541a7c9ff8` | [13_campaign_discovery_and_submissions/SCR-59_campaign_updates_source_status](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/13_campaign_discovery_and_submissions/SCR-59_campaign_updates_source_status) |
| SCR-60 | Clipflow - Creator Studio Submissions Tracker | `/submissions` | SCR-55 (`/campaigns`) | `3964744f420b4d5db3c70ed9dbc2c043` | [13_campaign_discovery_and_submissions/SCR-60_submissions_tracker](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/13_campaign_discovery_and_submissions/SCR-60_submissions_tracker) |
| SCR-61 | Clipflow - Creator Studio Submission Details & Performance | `/submissions/[id]` | SCR-60 (`/submissions`) | `e47b453118024d27bf65beebbac202c4` | [13_campaign_discovery_and_submissions/SCR-61_submission_details_performance](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/13_campaign_discovery_and_submissions/SCR-61_submission_details_performance) |

## 14 Trend Research Ai And Affiliates (6 screens)

| Inv ID | Title | Route | Parent Screen | Stitch ID | Local Folder |
|---|---|---|---|---|---|
| SCR-62 | Clipflow - Creator Studio Trend Discovery | `/trends` | SCR-04 (`/dashboard`) | `76603076aaa14619ac9b1c2f9439e2a4` | [14_trend_research_ai_and_affiliates/SCR-62_trend_discovery](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/14_trend_research_ai_and_affiliates/SCR-62_trend_discovery) |
| SCR-63 | Clipflow - Creator Studio Trend Details & Studio Launcher (Studio Obsidian) | `/trends/[id]` | SCR-62 (`/trends`) | `e576f1206512410583617d675ac26efb` | [14_trend_research_ai_and_affiliates/SCR-63_trend_details_studio_launcher](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/14_trend_research_ai_and_affiliates/SCR-63_trend_details_studio_launcher) |
| SCR-64 | Clipflow - Creator Studio AI Production Assistant (Studio Obsidian) | `/ai-assistant` | SCR-04 (`/dashboard`) | `2d5a565729af408aa02cc3269a575b34` | [14_trend_research_ai_and_affiliates/SCR-64_ai_production_assistant](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/14_trend_research_ai_and_affiliates/SCR-64_ai_production_assistant) |
| SCR-65 | Clipflow - Creator Studio AI Prompt Templates & Routing (Studio Obsidian) | `/ai-assistant/prompts` | SCR-64 (`/ai-assistant`) | `1be2bb9cd00847e2811a5ec160008fdb` | [14_trend_research_ai_and_affiliates/SCR-65_ai_prompt_templates_routing_history](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/14_trend_research_ai_and_affiliates/SCR-65_ai_prompt_templates_routing_history) |
| SCR-66 | Clipflow - Creator Studio Affiliate Product Discovery (Studio Obsidian) | `/affiliates` | SCR-04 (`/dashboard`) | `5b7a30a427544018bc6647132cfe50f9` | [14_trend_research_ai_and_affiliates/SCR-66_affiliate_product_discovery](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/14_trend_research_ai_and_affiliates/SCR-66_affiliate_product_discovery) |
| SCR-67 | Clipflow - Creator Studio Affiliate Link Tracking & Conversions (Studio Obsidian) | `/affiliates/tracking` | SCR-66 (`/affiliates`) | `91aa3dae6e07423fbad2adb1351ad86d` | [14_trend_research_ai_and_affiliates/SCR-67_affiliate_link_tracking_conversions](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/14_trend_research_ai_and_affiliates/SCR-67_affiliate_link_tracking_conversions) |

## 15 Finance And Cost Management (4 screens)

| Inv ID | Title | Route | Parent Screen | Stitch ID | Local Folder |
|---|---|---|---|---|---|
| SCR-68 | Clipflow - Creator Studio Finance Overview & Net Profit (Studio Obsidian) | `/finance` | SCR-04 (`/dashboard`) | `59d381a46218405e8f9f4efd518143a9` | [15_finance_and_cost_management/SCR-68_finance_overview_net_profit](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/15_finance_and_cost_management/SCR-68_finance_overview_net_profit) |
| SCR-69 | Clipflow - Creator Studio Expenses & Subscriptions Ledger (Studio Obsidian) | `/finance/expenses` | SCR-68 (`/finance`) | `a9f53102b76c44e3875f47f31a5f30a5` | [15_finance_and_cost_management/SCR-69_expenses_subscriptions_ledger](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/15_finance_and_cost_management/SCR-69_expenses_subscriptions_ledger) |
| SCR-70 | Clipflow - Creator Studio AI Budgets & Provider Pricing (Studio Obsidian) | `/finance/budgets` | SCR-68 (`/finance`) | `ad9b8b32e45c409a947292bbcf8a3418` | [15_finance_and_cost_management/SCR-70_ai_budgets_provider_pricing](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/15_finance_and_cost_management/SCR-70_ai_budgets_provider_pricing) |
| SCR-71 | Clipflow - Creator Studio Paid Operation Approvals & Cost Reconciliation (Studio Obsidian) | `/finance/approvals` | SCR-68 (`/finance`) | `1baf7fb1628641e593d73b2b6aa12193` | [15_finance_and_cost_management/SCR-71_paid_operation_approvals_reconciliation](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/15_finance_and_cost_management/SCR-71_paid_operation_approvals_reconciliation) |

## 16 Social Media And Publishing (5 screens)

| Inv ID | Title | Route | Parent Screen | Stitch ID | Local Folder |
|---|---|---|---|---|---|
| SCR-72 | Clipflow - Creator Studio Social Accounts & Channels (Studio Obsidian) | `/social-accounts` | SCR-04 (`/dashboard`) | `d8787f822ff34a11a95f44534a6a764b` | [16_social_media_and_publishing/SCR-72_social_accounts_channels](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/16_social_media_and_publishing/SCR-72_social_accounts_channels) |
| SCR-73 | Clipflow - Creator Studio Social Account Settings & Permissions (Studio Obsidian) | `/social-accounts/[accountId]` | SCR-72 (`/social-accounts`) | `5f902d423fad489baa7ce9cbe12e1f21` | [16_social_media_and_publishing/SCR-73_social_account_settings_permissions](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/16_social_media_and_publishing/SCR-73_social_account_settings_permissions) |
| SCR-74 | Clipflow - Creator Studio Calendar & Publish (Studio Obsidian) | `/calendar` | SCR-04 (`/dashboard`) | `df3b14c138ba4181b61471837a91f0bf` | [16_social_media_and_publishing/SCR-74_publishing_calendar_deadlines](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/16_social_media_and_publishing/SCR-74_publishing_calendar_deadlines) |
| SCR-75 | Clipflow - Creator Studio Publish & Schedule Composer (Studio Obsidian) | `/publish/new` | SCR-74 (`/calendar`) | `af30262c2a124a658214498bca1cd4b7` | [16_social_media_and_publishing/SCR-75_publish_schedule_composer](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/16_social_media_and_publishing/SCR-75_publish_schedule_composer) |
| SCR-76 | Clipflow - Creator Studio Publication History & Retries (Studio Obsidian) | `/publish/history` | SCR-74 (`/calendar`) | `384d93e1499f446da17015237036ed5a` | [16_social_media_and_publishing/SCR-76_publication_history_queue_retries](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/16_social_media_and_publishing/SCR-76_publication_history_queue_retries) |

## 17 Analytics And Recommendations (3 screens)

| Inv ID | Title | Route | Parent Screen | Stitch ID | Local Folder |
|---|---|---|---|---|---|
| SCR-77 | Clipflow - Creator Studio Content Performance Dashboard | `/analytics` | SCR-04 (`/dashboard`) | `3a29e173b13a4cb8939f628ddb9eac24` | [17_analytics_and_recommendations/SCR-77_content_performance_dashboard](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/17_analytics_and_recommendations/SCR-77_content_performance_dashboard) |
| SCR-78 | Clipflow - Creator Studio Workspace & Project Comparison | `/analytics/compare` | SCR-77 (`/analytics`) | `677e066c0f904f86afccc61ccb19e71a` | [17_analytics_and_recommendations/SCR-78_workspace_project_comparison](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/17_analytics_and_recommendations/SCR-78_workspace_project_comparison) |
| SCR-79 | Clipflow - Creator Studio AI Performance Insights & Recommendations | `/analytics/recommendations` | SCR-77 (`/analytics`) | `3bd8082fd71d4545b7064151af0dfc12` | [17_analytics_and_recommendations/SCR-79_ai_performance_insights_recommendations](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/17_analytics_and_recommendations/SCR-79_ai_performance_insights_recommendations) |

## 18 Learning Hub (2 screens)

| Inv ID | Title | Route | Parent Screen | Stitch ID | Local Folder |
|---|---|---|---|---|---|
| SCR-80 | Clipflow - Creator Studio Learning Hub | `/learning` | SCR-04 (`/dashboard`) | `f897e533cbbe4e889ed892cfdb677d24` | [18_learning_hub/SCR-80_learning_hub](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/18_learning_hub/SCR-80_learning_hub) |
| SCR-81 | Clipflow - Creator Studio Lesson Details & Learning Path | `/learning/[id]` | SCR-80 (`/learning`) | `5ad2e4f1e6ae4181ad4047b1a300c590` | [18_learning_hub/SCR-81_lesson_details_learning_path](file:///c:/Users/mriya/OneDrive/Desktop/CLIPFLOW/STITCH_DESIGNS/18_learning_hub/SCR-81_lesson_details_learning_path) |
