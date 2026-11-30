/**
 * Phase 07 Regression & Real 2-Min Speech Video E2E API Tests
 * Run with:  node test-phase07-regression.mjs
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

async function req(method, pathUrl, body) {
  const headers = { 'Content-Type': 'application/json' };
  const ch = cookieHeader();
  if (ch) headers['Cookie'] = ch;
  const r = await fetch(`${BASE}${pathUrl}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  parseCookies(r);
  const json = await r.json().catch(() => ({}));
  return { status: r.status, json };
}

async function uploadFile(filePath, name, category, mimeType) {
  const buf = fs.readFileSync(filePath);
  const blob = new Blob([buf], { type: mimeType });
  const form = new FormData();
  form.append('file', blob, name);
  form.append('name', name);
  form.append('category', category);
  const r = await fetch(`${BASE}/api/assets/upload`, {
    method: 'POST',
    headers: { Cookie: cookieHeader() },
    body: form,
  });
  const json = await r.json().catch(() => ({}));
  return { status: r.status, json };
}

// ── 1. Auth ──────────────────────────────────────────────────────────────────
console.log('\n[1] Auth — register + login');
const email = `reg_${Date.now()}@test.com`;
const { status: regStatus } = await req('POST', '/api/auth/register', {
  displayName: 'Reg',
  email,
  password: 'RegPass123',
});
ok('Register returns 201', regStatus === 201);

const loginRes = await fetch(`${BASE}/api/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password: 'RegPass123' }),
});
parseCookies(loginRes);
ok('Login sets session cookie', Object.keys(cookieStore).length > 0);

const { status: meStatus } = await req('GET', '/api/auth/me', null);
ok('GET /api/auth/me returns 200 after login', meStatus === 200);

// ── 2. AI Budget — default $0 blocks external calls ──────────────────────────
console.log('\n[2] AI Budget guard');
const { status: budgetStatus, json: budgetJson } = await req('GET', '/api/ai/budget', null);
ok('Budget endpoint returns 200', budgetStatus === 200);
ok('Default monthly limit is $0', (budgetJson.data?.monthlyLimitUsd ?? 0) === 0);

const { status: analyzeStatus402 } = await req('POST', '/api/ai/analyze', {
  taskType: 'clip_moment_analysis',
  executionMode: 'direct_api',
});
ok('direct_api call blocked with 402 when budget is $0', analyzeStatus402 === 402);

// ── 3. Supporting Document + Real 2-Min Video Upload + Clipping Session ──────
console.log('\n[3] Supporting Reference + Real 2-Min Speech Video Upload');
const tmpDoc = path.join(process.cwd(), 'scratch', 'reg-brief.txt');
fs.mkdirSync(path.dirname(tmpDoc), { recursive: true });
fs.writeFileSync(tmpDoc, 'Creator brief: highlight productivity tips, morning routine steps, and actionable advice.');

const docUp = await uploadFile(tmpDoc, 'reg-brief.txt', 'document', 'text/plain');
ok('Supporting TXT document uploaded', docUp.status === 201 && Boolean(docUp.json.data?._id));
fs.unlinkSync(tmpDoc);

const videoPath = path.join(process.cwd(), 'public', '.qa-assets', 'p7_real_2min_speech.mp4');
const videoExists = fs.existsSync(videoPath);
ok('2-min test video exists on disk', videoExists);

let sessionId = '';
if (videoExists) {
  const vidUp = await uploadFile(videoPath, 'p7_real_2min_speech.mp4', 'video', 'video/mp4');
  ok('2-min video uploaded to vault', vidUp.status === 201 && Boolean(vidUp.json.data?._id));

  const createSess = await req('POST', '/api/clipping', {
    title: 'QA Regression 2-Min Speech',
    sourceAssetId: vidUp.json.data._id,
    supportingAssetIds: docUp.json.data?._id ? [docUp.json.data._id] : [],
  });
  ok('Clipping session created with supportingAssetIds', createSess.status === 201);
  sessionId = createSess.json.data?._id || '';
  ok(
    'Session persisted supportingAssetIds',
    Array.isArray(createSess.json.data?.supportingAssetIds) &&
      createSess.json.data.supportingAssetIds.length === 1
  );
  ok(
    'Source metadata probed (~120s)',
    (createSess.json.data?.sourceMetadata?.durationSec || 0) > 100
  );
}

// ── 4. Graceful empty/untranscribed session handling ─────────────────────────
console.log('\n[4] Graceful handling before transcript exists');
if (sessionId) {
  const { status: sEmpty, json: jEmpty } = await req('POST', '/api/ai/analyze', {
    taskType: 'clip_moment_analysis',
    executionMode: 'local_free',
    clippingSessionId: sessionId,
  });
  ok('Analyze before transcript returns 200', sEmpty === 200);
  ok(
    'Suggestions array is empty when no transcript',
    Array.isArray(jEmpty.data?.output?.suggestions) && jEmpty.data.output.suggestions.length === 0
  );
  ok('Helpful summary returned', (jEmpty.data?.output?.summary || '').length > 15);
}

// ── 5. Real Whisper Transcription on 2-Min Video ─────────────────────────────
console.log('\n[5] Real faster-whisper transcription on 2-min speech video');
let transcriptSegmentsCount = 0;
if (sessionId) {
  const trStart = await req('POST', `/api/clipping/${sessionId}/transcribe`, {
    force: false,
    model: 'base',
  });
  ok('Transcription job queued', trStart.status === 200 || trStart.status === 201 || trStart.status === 202);

  // Poll up to 90s for transcription completion
  const deadline = Date.now() + 90_000;
  let sessionData = null;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 2500));
    const poll = await req('GET', `/api/clipping/${sessionId}`, null);
    const segs = poll.json.data?.transcript?.segments;
    if (Array.isArray(segs) && segs.length > 0) {
      sessionData = poll.json.data;
      transcriptSegmentsCount = segs.length;
      break;
    }
    const failedJob = (poll.json.jobs || []).find((j) => j.type === 'TRANSCRIPTION' && j.status === 'FAILED');
    if (failedJob) {
      console.error('  Transcription job failed:', failedJob.error);
      break;
    }
  }
  ok(
    'Whisper produced real speech segments',
    transcriptSegmentsCount >= 3,
    `${transcriptSegmentsCount} segments`
  );
  ok('Transcript text is non-empty', (sessionData?.transcript?.text || '').length > 50);
}

// ── 6. AI Suggest Moments (local_free rule-based on real transcript) ─────────
console.log('\n[6] AI Suggest Moments (rule-based on real transcript)');
if (sessionId && transcriptSegmentsCount > 0) {
  const { status: s6, json: j6 } = await req('POST', '/api/ai/analyze', {
    taskType: 'clip_moment_analysis',
    executionMode: 'local_free',
    clippingSessionId: sessionId,
  });
  ok('local_free clip_moment_analysis returns 200', s6 === 200);
  const sugs = j6.data?.output?.suggestions || [];
  ok('At least 3 clip recommendations generated', sugs.length >= 3, `${sugs.length} suggestions`);
  if (sugs.length > 0) {
    const first = sugs[0];
    ok('Suggestion has title', typeof first.title === 'string' && first.title.length > 5);
    ok('Suggestion has valid startSec/endSec', first.endSec > first.startSec && first.startSec >= 0);
    ok('Hook is not generic placeholder', !/Stop scrolling if you are still doing/.test(first.hook || ''));
    ok('Hook is extracted from real transcript', (first.hook || '').length >= 15);
    ok('Has hashtags & seoKeywords', Array.isArray(first.hashtags) && first.hashtags.length > 0 && Array.isArray(first.seoKeywords));
    ok('Reason clearly states rule-based', /rule-based/i.test(first.reason || ''));
  }
  ok('recommendationSource is rule_based', j6.data?.output?.recommendationSource === 'rule_based');
  ok(
    'Supporting document included in promptPreview',
    (j6.data?.generation?.promptPreview || '').includes('reg-brief.txt')
  );
}

// ── 7. Manual AI Prompt + Structured JSON Import + Persistence ───────────────
console.log('\n[7] Manual AI Prompt + JSON Import + Persistence');
if (sessionId && transcriptSegmentsCount > 0) {
  const { status: s7, json: j7 } = await req('POST', '/api/ai/analyze', {
    taskType: 'clip_moment_analysis',
    executionMode: 'manual_assisted',
    clippingSessionId: sessionId,
  });
  ok('manual_assisted returns 200', s7 === 200);
  ok('Status is awaiting_manual_import', j7.data?.generation?.status === 'awaiting_manual_import');
  const genId = j7.data?.generation?._id;
  ok('promptPreview contains <<<UNTRUSTED_DATA>>>', (j7.data?.generation?.promptPreview || '').includes('<<<UNTRUSTED_DATA>>>'));

  const structuredImport = JSON.stringify({
    summary: 'Manual LLM imported clip suggestions',
    suggestions: [
      {
        title: 'Imported Hook Moment',
        startSec: 5,
        endSec: 25,
        hook: 'Key takeaway from the speech.',
        caption: 'Watch this key moment!',
        hashtags: ['#clipflow', '#ai'],
        seoKeywords: ['speech', 'takeaway'],
        reason: 'Selected by external LLM.',
      },
    ],
  });
  const impRes = await req('PATCH', '/api/ai/history', {
    generationId: genId,
    manualJsonText: structuredImport,
  });
  ok('PATCH /api/ai/history imports valid JSON (200)', impRes.status === 200);
  ok('Imported recommendationSource is manual_imported', impRes.json.data?.recommendationSource === 'manual_imported');

  const verifySess = await req('GET', `/api/clipping/${sessionId}`, null);
  ok(
    'GET /api/clipping/[id] returns persisted aiRecommendation',
    verifySess.json.aiRecommendation?._id === genId &&
      verifySess.json.aiRecommendation?.output?.suggestions?.length === 1
  );
}

// ── 8. Idempotency ────────────────────────────────────────────────────────────
console.log('\n[8] Idempotency');
const idempKey = `idem-${Date.now()}`;
const basePayload = {
  taskType: 'multimodal_analysis',
  executionMode: 'local_free',
  idempotencyKey: idempKey,
  promptText: 'Idempotency test prompt',
  inputs: [],
};
const { json: i1 } = await req('POST', '/api/ai/analyze', basePayload);
const { json: i2 } = await req('POST', '/api/ai/analyze', basePayload);
ok(
  'Same idempotencyKey returns same generationId',
  Boolean(i1.data?.generation?._id) && i1.data?.generation?._id === i2.data?.generation?._id
);

// ── 9. SSRF protection ────────────────────────────────────────────────────────
console.log('\n[9] SSRF protection (authenticated)');
const ssrfUrls = [
  'http://169.254.169.254/latest/meta-data/',
  'http://localhost:27017',
  'http://127.0.0.1:22',
  'http://10.0.0.1/admin',
];
for (const url of ssrfUrls) {
  const { status } = await req('POST', '/api/inputs/ingest-url', { url });
  ok(`SSRF blocked for ${url.slice(0, 32)}... → ${status}`, status === 400 || status === 403 || status === 422);
}

// ── 10. AI History edge cases ─────────────────────────────────────────────────
console.log('\n[10] AI History edge cases');
const { status: histStatus } = await req('PATCH', '/api/ai/history', {
  generationId: 'nonexistent-000000000000',
  manualJsonText: '{"suggestions":[]}',
});
ok('PATCH /api/ai/history with invalid ID returns 404 or 400', histStatus === 404 || histStatus === 400);

// ── Results ──────────────────────────────────────────────────────────────────
console.log(`\n${'─'.repeat(60)}`);
console.log(`Total: ${passed + failed} | ✅ ${passed} passed | ❌ ${failed} failed`);
if (failed > 0) {
  console.log('\nFailed tests:');
  results.filter((r) => !r.pass).forEach((r) => console.log(`  - ${r.label}`));
  process.exit(1);
}
