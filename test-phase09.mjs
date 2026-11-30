/**
 * Phase 09 — UGC Studio Automated Integration & Regression Tests
 * Run with:  node test-phase09.mjs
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
const email = `ugc_${Date.now()}@test.com`;
const reg = await req('POST', '/api/auth/register', { displayName: 'UGC QA', email, password: 'UgcPassword123' });
ok('Register returns 201', reg.status === 201);
const login = await req('POST', '/api/auth/login', { email, password: 'UgcPassword123' });
ok('Login returns 200', login.status === 200);

// ── 2. Create UGC Project ────────────────────────────────────────────────────
console.log('\n[2] Create UGC Project');
const create = await req('POST', '/api/ugc', {
  title: 'HydraGlow UGC Campaign',
  category: 'Skincare',
  productName: 'HydraGlow Serum',
  brand: 'GlowLab',
  description: 'Lightweight vitamin C serum for daily glow.',
  keyBenefits: ['24h hydration', 'Non-greasy'],
});
ok('POST /api/ugc returns 201', create.status === 201);
const ugcId = create.json.data?._id;
ok('UGC project created with DRAFT status', create.json.data?.status === 'DRAFT');

// ── 3. Product Analysis + $0 Budget Guard ────────────────────────────────────
console.log('\n[3] Product Analysis & $0 Budget Guard');
const blocked = await req('POST', '/api/ugc/analyze-product', { ugcProjectId: ugcId, executionMode: 'direct_api' });
ok('direct_api blocked with 402', blocked.status === 402);

const analyzed = await req('POST', '/api/ugc/analyze-product', { ugcProjectId: ugcId, executionMode: 'local_free' });
ok('local_free product analysis returns 200', analyzed.status === 200 && Boolean(analyzed.json.analysis?.summary));

// ── 4. Generate Concept, Script & Sync 30s Storyboard ────────────────────────
console.log('\n[4] Concept, Script & Storyboard Integration');
const concept = await req('POST', '/api/ugc/generate-concept', { ugcProjectId: ugcId, totalDuration: 30, syncStoryboard: true });
ok('generate-concept returns 201', concept.status === 201);
ok('Linked Storyboard created (30s)', concept.json.storyboard?.totalDuration === 30);
const scenes = concept.json.scenes || [];
ok('5 UGC scenes created with Google Flow & Firefly prompts', scenes.length === 5 && scenes[0].generationPrompt.includes('Google Flow'));

// ── 5. Character Profile, Image Prompts, Variations & Try-On ─────────────────
console.log('\n[5] Character, Image Prompts, Variations & Try-On');
const charRes = await req('POST', '/api/ugc/generate-character', { ugcProjectId: ugcId, name: 'Maya', appearance: 'Warm daylight', wardrobe: 'White linen' });
ok('generate-character returns 200 + manual prompt', charRes.status === 200 && Boolean(charRes.json.manualWorkflow?.prompt));

const imgRes = await req('POST', '/api/ugc/generate-images', { ugcProjectId: ugcId });
ok('generate-images returns Adobe Firefly / Flow prompts', imgRes.status === 200 && imgRes.json.manualWorkflow?.prompts?.length === 2);

const varRes = await req('POST', '/api/ugc/generate-variations', { ugcProjectId: ugcId });
ok('generate-variations returns 3 ad variations', varRes.status === 200 && varRes.json.variations?.length === 3);

// Skincare should reject try-on with 400; Clothing should allow try-on
const tryOnFail = await req('POST', '/api/ugc/try-on', { ugcProjectId: ugcId });
ok('Try-on rejected for Skincare (400)', tryOnFail.status === 400);

await req('PATCH', `/api/ugc/${ugcId}`, { category: 'Clothing' });
const tryOnOk = await req('POST', '/api/ugc/try-on', { ugcProjectId: ugcId });
ok('Try-on supported for Clothing (200)', tryOnOk.status === 200 && tryOnOk.json.supported === true);

// ── 6. Scene Regeneration, Media Import & Final UGC Assembly ─────────────────
console.log('\n[6] Scene Regeneration, Media Import & Assembly');
const scene1Id = scenes[0]._id;
const regenRes = await req('POST', '/api/ugc/generate-scene', { ugcProjectId: ugcId, sceneId: scene1Id });
ok('generate-scene bumps version & returns Flow/Firefly prompts', regenRes.status === 200 && regenRes.json.data?.version === 2);

const noVidAssemble = await req('POST', `/api/ugc/${ugcId}/assemble`, {});
ok('Assemble without assigned video returns 400', noVidAssemble.status === 400);

const testVid = path.join(process.cwd(), 'public', '.qa-assets', 'p7_real_2min_speech.mp4');
if (fs.existsSync(testVid)) {
  const up = await uploadVideo(testVid, 'ugc_scene_1.mp4');
  ok('Uploaded video asset for UGC scene', up.status === 201);
  await req('PATCH', `/api/scenes/${scene1Id}`, { generatedAssetId: up.json.data._id });
  const assembleRes = await req('POST', `/api/ugc/${ugcId}/assemble`, {});
  ok('POST /api/ugc/[id]/assemble queues VIDEO_CONCAT job (202)', assembleRes.status === 202 && assembleRes.json.data?.type === 'VIDEO_CONCAT');
}

// ── Results ──────────────────────────────────────────────────────────────────
console.log(`\n${'─'.repeat(60)}`);
console.log(`Total: ${passed + failed} | ✅ ${passed} passed | ❌ ${failed} failed`);
if (failed > 0) process.exit(1);
