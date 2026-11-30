/**
 * Phase 08 — Storyboard Engine Automated Integration & Regression Tests
 * Run with:  node test-phase08.mjs
 * Server (localhost:3000) and Worker must be running.
 */
import fs from 'fs';
import path from 'path';

const BASE = 'http://localhost:3000';
let passed = 0;
let failed = 0;
const results = [];

function ok(label, cond, detail = '') {
  if (cond) {
    console.log(`  ✅  ${label}${detail ? ` (${detail})` : ''}`);
    passed++;
    results.push({ label, pass: true });
  } else {
    console.error(`  ❌  ${label}${detail ? ` (${detail})` : ''}`);
    failed++;
    results.push({ label, pass: false });
  }
}

let cookieStore = {};
function parseCookies(res) {
  const raw = res.headers.get('set-cookie');
  if (!raw) return;
  for (const part of raw.split(/,(?=[^;]+=[^;]+)/)) {
    const [kv] = part.trim().split(';');
    const idx = kv.indexOf('=');
    if (idx < 0) continue;
    cookieStore[kv.slice(0, idx).trim()] = kv.slice(idx + 1).trim();
  }
}
function cookieHeader() {
  return Object.entries(cookieStore)
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}
async function req(method, url, body) {
  const headers = { 'Content-Type': 'application/json' };
  const ch = cookieHeader();
  if (ch) headers['Cookie'] = ch;
  const r = await fetch(`${BASE}${url}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  parseCookies(r);
  const json = await r.json().catch(() => ({}));
  return { status: r.status, json };
}
async function uploadVideo(filePath, name) {
  const buf = fs.readFileSync(filePath);
  const blob = new Blob([buf], { type: 'video/mp4' });
  const form = new FormData();
  form.append('file', blob, name);
  form.append('name', name);
  form.append('category', 'video');
  const r = await fetch(`${BASE}/api/assets/upload`, {
    method: 'POST',
    headers: { Cookie: cookieHeader() },
    body: form,
  });
  return { status: r.status, json: await r.json().catch(() => ({})) };
}

// ── 1. Auth ──────────────────────────────────────────────────────────────────
console.log('\n[1] Auth');
const email = `sb_${Date.now()}@test.com`;
const reg = await req('POST', '/api/auth/register', { displayName: 'SB QA', email, password: 'SbPassword123' });
ok('Register user returns 201', reg.status === 201);
const login = await req('POST', '/api/auth/login', { email, password: 'SbPassword123' });
ok('Login returns 200', login.status === 200);

// ── 2. AI Storyboard Generation + Budget Guard ──────────────────────────────
console.log('\n[2] AI Storyboard Generation & $0 Budget Guard');
const blocked = await req('POST', '/api/ai/storyboards', {
  title: 'Blocked Paid Storyboard',
  totalDuration: 30,
  executionMode: 'direct_api',
  approvedPaidExecution: true,
});
ok('direct_api blocked with 402 when budget is $0', blocked.status === 402);

const sbCreate = await req('POST', '/api/ai/storyboards', {
  title: 'HydraGlow 30s UGC Ad',
  concept: 'Morning skincare hydration routine',
  totalDuration: 30,
  executionMode: 'local_free',
  characterName: 'Maya',
  productName: 'HydraGlow Serum',
});
ok('local_free storyboard created (201)', sbCreate.status === 201);
const sbId = sbCreate.json.data?._id;
const projectId = sbCreate.json.data?.projectId;
const initialScenes = sbCreate.json.scenes || [];
ok('Storyboard has 5 scenes totaling 30s', initialScenes.length === 5 && initialScenes[4]?.endTime === 30);
ok('Storyboard sourceMode is rule_based', sbCreate.json.data?.sourceMode === 'rule_based');

// ── 3. Project Storyboards List & Character/Product Profiles ─────────────────
console.log('\n[3] Project Storyboards & Profiles');
const projList = await req('GET', `/api/projects/${projectId}/storyboards`, null);
ok('GET /api/projects/[id]/storyboards returns 200', projList.status === 200 && projList.json.data?.length === 1);

const patchSb = await req('PATCH', `/api/storyboards/${sbId}`, {
  characterProfile: { name: 'Maya', appearance: 'Warm natural lighting', wardrobe: 'White linen shirt', voiceTone: 'Friendly', referenceAssetIds: [] },
  productProfile: { name: 'HydraGlow Serum', category: 'Skincare', keyBenefits: ['24h hydration'], ctaText: 'Shop now', referenceAssetIds: [] },
});
ok('PATCH storyboard profiles returns 200', patchSb.status === 200 && patchSb.json.data?.characterProfile?.wardrobe === 'White linen shirt');

// ── 4. Scene Duration Validation, Add, Update, Duplicate, Reorder, Delete ────
console.log('\n[4] Scene CRUD, Validation & Reordering');
const overAdd = await req('POST', `/api/storyboards/${sbId}/scenes`, { duration: 10, purpose: 'Overflow' });
ok('Adding scene exceeding 30s limit rejected (400)', overAdd.status === 400);

// Increase storyboard totalDuration to 40s, then add + duplicate + reorder + delete
await req('PATCH', `/api/storyboards/${sbId}`, { totalDuration: 40 });
const addRes = await req('POST', `/api/storyboards/${sbId}/scenes`, {
  duration: 5,
  purpose: 'Bonus Testimonial',
  script: 'My skin feels amazing!',
  cameraMovement: 'Handheld close-up',
});
ok('Add scene within 40s limit succeeds (201)', addRes.status === 201 && addRes.json.data?.length === 6);

const scene6Id = addRes.json.data[5]._id;
const scene1Id = addRes.json.data[0]._id;

const dupScene = await req('POST', `/api/scenes/${scene6Id}/duplicate`, {});
ok('Duplicate scene succeeds (201)', dupScene.status === 201 && dupScene.json.data?.length === 7);

const scene7Id = dupScene.json.data[6]._id;
const delScene = await req('DELETE', `/api/scenes/${scene7Id}`, null);
ok('Delete scene succeeds & renumbers (6 scenes)', delScene.status === 200 && delScene.json.scenes?.length === 6);

// Reorder: move scene6Id to position 0
const reorderedIds = [scene6Id, ...addRes.json.data.slice(0, 5).map((s) => s._id)];
const reordRes = await req('PATCH', `/api/storyboards/${sbId}/reorder`, { sceneIds: reorderedIds });
ok('Reorder scenes updates sceneNumber & timings', reordRes.status === 200 && reordRes.json.data[0]._id === scene6Id && reordRes.json.data[0].startTime === 0);

// ── 5. Scene Approve & Regenerate ────────────────────────────────────────────
console.log('\n[5] Scene Approval & Regeneration');
const appScene = await req('POST', `/api/scenes/${scene1Id}/approve`, {});
ok('Approve scene sets status APPROVED', appScene.status === 200 && appScene.json.data?.status === 'APPROVED');

const regScene = await req('POST', `/api/scenes/${scene1Id}/regenerate`, {});
ok('Regenerate scene bumps version to 2', regScene.status === 200 && regScene.json.data?.version === 2);

// ── 6. Storyboard Versioning & Approval ──────────────────────────────────────
console.log('\n[6] Storyboard Versioning & Approval');
const appSb = await req('POST', `/api/storyboards/${sbId}/approve`, {});
ok('Approve storyboard sets APPROVED', appSb.status === 200 && appSb.json.data?.approvalStatus === 'APPROVED');

const delApproved = await req('DELETE', `/api/storyboards/${sbId}`, null);
ok('Deleting APPROVED storyboard is blocked (409)', delApproved.status === 409);

const dupSb = await req('POST', `/api/storyboards/${sbId}/duplicate`, {});
ok('Duplicate storyboard creates v2 DRAFT', dupSb.status === 201 && dupSb.json.data?.version === 2 && dupSb.json.data?.approvalStatus === 'DRAFT');
const sbV2Id = dupSb.json.data?._id;

// Delete v2 draft
const delV2 = await req('DELETE', `/api/storyboards/${sbV2Id}`, null);
ok('Deleting DRAFT v2 succeeds', delV2.status === 200);

// ── 7. Manual AI Prompt Pack & JSON Import ───────────────────────────────────
console.log('\n[7] Manual AI Storyboard Prompt & JSON Import');
const manPack = await req('POST', '/api/ai/storyboards', {
  title: 'Manual Prompt Storyboard',
  totalDuration: 15,
  executionMode: 'manual_assisted',
});
ok('manual_assisted returns promptPack', manPack.status === 200 && Boolean(manPack.json.data?.promptPack));

const manImport = await req('POST', '/api/ai/storyboards', {
  title: 'Imported AI Storyboard',
  totalDuration: 15,
  executionMode: 'manual_assisted',
  manualJsonText: JSON.stringify({
    hook: 'Imported hook',
    cta: 'Imported CTA',
    scenes: [
      { purpose: 'Hook', duration: 5, script: 'Line 1', visualDescription: 'Vis 1', generationPrompt: 'Prompt 1', cameraMovement: 'Zoom' },
      { purpose: 'CTA', duration: 10, script: 'Line 2', visualDescription: 'Vis 2', generationPrompt: 'Prompt 2', cameraMovement: 'Static' },
    ],
  }),
});
ok('Manual JSON import creates storyboard (201)', manImport.status === 201 && manImport.json.data?.sourceMode === 'manual_imported');

// ── 8. Scene Asset Assignment & Rendering Pipeline (VIDEO_CONCAT) ────────────
console.log('\n[8] Scene Asset Assignment & Render Pipeline');
const noAssetRender = await req('POST', `/api/storyboards/${sbId}/render`, {});
ok('Render without assigned video assets returns 400', noAssetRender.status === 400);

const testVid = path.join(process.cwd(), 'public', '.qa-assets', 'p7_real_2min_speech.mp4');
if (fs.existsSync(testVid)) {
  const up = await uploadVideo(testVid, 'sb_scene_clip.mp4');
  ok('Test video uploaded for scene assignment', up.status === 201);
  const assetId = up.json.data._id;

  const assignRes = await req('PATCH', `/api/scenes/${scene1Id}`, { generatedAssetId: assetId });
  ok('Assign video asset to scene returns 200', assignRes.status === 200 && String(assignRes.json.data?.generatedAssetId) === assetId);

  const renderRes = await req('POST', `/api/storyboards/${sbId}/render`, {});
  ok('POST /api/storyboards/[id]/render queues VIDEO_CONCAT job (202)', renderRes.status === 202 && renderRes.json.data?.type === 'VIDEO_CONCAT');
}

// ── Results ──────────────────────────────────────────────────────────────────
console.log(`\n${'─'.repeat(60)}`);
console.log(`Total: ${passed + failed} | ✅ ${passed} passed | ❌ ${failed} failed`);
if (failed > 0) {
  console.log('\nFailed tests:');
  results.filter((r) => !r.pass).forEach((r) => console.log(`  - ${r.label}`));
  process.exit(1);
}
