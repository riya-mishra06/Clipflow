import mongoose from 'mongoose';
import { Workspace } from '@/models/Workspace';
import { detectUrlInput } from '@/lib/inputDetector';
import { validateExternalFeedUrl } from '@/lib/security';
import { safeFetchWithRedirects } from '@/lib/urlIngestor';

export function isValidAuthenticatedUserId(userId: string): boolean {
  if (!userId) return false;
  if (mongoose.Types.ObjectId.isValid(userId)) return true;
  if (process.env.NODE_ENV === 'development' && userId === 'dev-local-user') {
    return true;
  }
  return false;
}

export function ownerIdFilter(userId: string) {
  if (mongoose.Types.ObjectId.isValid(userId)) {
    return { $in: [userId, new mongoose.Types.ObjectId(userId)] };
  }
  return userId;
}

export async function assertWorkspaceAccess(
  userId: string,
  workspaceId?: string | null
): Promise<{ valid: boolean; workspaceName?: string }> {
  if (!workspaceId || workspaceId === 'all') {
    return { valid: true };
  }
  if (!mongoose.Types.ObjectId.isValid(workspaceId)) {
    return { valid: false };
  }
  const ws = await Workspace.findOne({
    _id: workspaceId,
    ownerId: ownerIdFilter(userId),
  })
    .select('_id name')
    .lean();
  if (!ws) return { valid: false };
  return { valid: true, workspaceName: ws.name };
}

export function extractYouTubeVideoId(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl);
    if (u.hostname.includes('youtu.be')) {
      return u.pathname.replace('/', '').split('/')[0] || null;
    }
    if (u.hostname.includes('youtube.com')) {
      if (u.pathname.startsWith('/shorts/')) {
        return u.pathname.split('/')[2] || null;
      }
      return u.searchParams.get('v');
    }
  } catch {
    return null;
  }
  return null;
}

function parseIsoDurationSec(iso?: string): number | undefined {
  if (!iso) return undefined;
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return undefined;
  const h = Number(m[1] || 0);
  const min = Number(m[2] || 0);
  const s = Number(m[3] || 0);
  return h * 3600 + min * 60 + s;
}

export async function inspectReferenceUrl(rawUrl: string): Promise<{
  finalUrl: string;
  platform: string;
  title: string;
  description: string;
  creatorName: string;
  thumbnailUrl?: string;
  durationSec?: number;
  verifiedMetrics: {
    views?: number | null;
    likes?: number | null;
    comments?: number | null;
    publishedAt?: string | null;
    dataSource: 'youtube_api' | 'unavailable';
    lastFetchedAt?: string | null;
    verificationStatus: 'verified_api' | 'unavailable';
  };
  notice?: string;
}> {
  validateExternalFeedUrl(rawUrl);
  const detected = detectUrlInput(rawUrl);
  const platform = detected.platform || 'website';

  // 1. Official YouTube Data API v3
  if (platform === 'youtube') {
    const vid = extractYouTubeVideoId(rawUrl);
    const ytKey = process.env.YOUTUBE_API_KEY?.trim();
    if (vid && ytKey) {
      try {
        const res = await fetch(
          `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,statistics&id=${encodeURIComponent(vid)}&key=${encodeURIComponent(ytKey)}`,
          { signal: AbortSignal.timeout(10_000) }
        );
        if (res.ok) {
          const json = await res.json();
          const item = json?.items?.[0];
          if (item) {
            const sn = item.snippet || {};
            const st = item.statistics || {};
            const cd = item.contentDetails || {};
            return {
              finalUrl: rawUrl,
              platform: 'youtube',
              title: String(sn.title || '').slice(0, 150),
              description: String(sn.description || '').slice(0, 1000),
              creatorName: String(sn.channelTitle || ''),
              thumbnailUrl:
                sn.thumbnails?.high?.url || sn.thumbnails?.medium?.url || sn.thumbnails?.default?.url,
              durationSec: parseIsoDurationSec(cd.duration),
              verifiedMetrics: {
                views: st.viewCount !== undefined ? Number(st.viewCount) : null,
                likes: st.likeCount !== undefined ? Number(st.likeCount) : null,
                comments: st.commentCount !== undefined ? Number(st.commentCount) : null,
                publishedAt: sn.publishedAt || null,
                dataSource: 'youtube_api',
                lastFetchedAt: new Date().toISOString(),
                verificationStatus: 'verified_api',
              },
              notice: 'Retrieved verified YouTube public metadata. Private retention/watch-time is unavailable via public API.',
            };
          }
        }
      } catch {
        // Fallback below
      }
    }
  }

  // 2. Auth-gated social platforms (Instagram, TikTok, Twitch): reference-only, never bypass auth
  if (['instagram', 'tiktok', 'twitch'].includes(platform)) {
    return {
      finalUrl: rawUrl,
      platform,
      title: '',
      description: '',
      creatorName: '',
      verifiedMetrics: {
        dataSource: 'unavailable',
        verificationStatus: 'unavailable',
      },
      notice: `${platform.toUpperCase()} restricts automated scraping. Original URL saved safely—enter metadata, observations, or upload authorized media manually.`,
    };
  }

  // 3. General SSRF-safe website OpenGraph metadata
  try {
    const { response, finalUrl } = await safeFetchWithRedirects(rawUrl);
    if (!response.ok) {
      return {
        finalUrl,
        platform,
        title: '',
        description: '',
        creatorName: '',
        verifiedMetrics: { dataSource: 'unavailable', verificationStatus: 'unavailable' },
        notice: `URL returned HTTP ${response.status}. Enter metadata manually.`,
      };
    }

    const ct = (response.headers.get('content-type') || '').toLowerCase();
    if (!ct.includes('text/html') && !ct.includes('application/xhtml+xml')) {
      return {
        finalUrl,
        platform,
        title: '',
        description: '',
        creatorName: '',
        verifiedMetrics: { dataSource: 'unavailable', verificationStatus: 'unavailable' },
      };
    }

    const reader = response.body?.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    if (reader) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          total += value.byteLength;
          if (total > 512 * 1024) {
            await reader.cancel().catch(() => {});
            break;
          }
          chunks.push(value);
        }
      }
    }

    const html = Buffer.concat(chunks).toString('utf8');
    const title = (
      html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
      html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ||
      ''
    )
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 150);
    const description = (
      html.match(/<meta[^>]+(?:property|name)=["'](?:og:description|description)["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
      ''
    )
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 1000);
    const thumbnailUrl =
      html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1]?.trim() ||
      undefined;

    return {
      finalUrl,
      platform,
      title,
      description,
      creatorName: '',
      thumbnailUrl,
      verifiedMetrics: { dataSource: 'unavailable', verificationStatus: 'unavailable' },
    };
  } catch (err: any) {
    return {
      finalUrl: rawUrl,
      platform,
      title: '',
      description: '',
      creatorName: '',
      verifiedMetrics: { dataSource: 'unavailable', verificationStatus: 'unavailable' },
      notice: err?.message || 'Could not fetch metadata automatically. Enter details manually.',
    };
  }
}

export async function invokeGeminiJson(
  apiKey: string,
  parts: Array<Record<string, unknown>>,
  temperature = 0.35
): Promise<{ parsed: any; modelUsed: string }> {
  const models = ['gemini-3-flash-preview', 'gemini-2.5-flash-lite', 'gemini-flash-latest'];
  let lastError = 'Gemini request failed';

  for (const model of models) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(15_000),
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: { temperature, responseMimeType: 'application/json' },
          }),
        }
      );
      if (res.ok) {
        const json = await res.json();
        const raw = json?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
        return { parsed: JSON.parse(raw), modelUsed: model };
      }
      lastError = `Gemini (${model}) returned ${res.status}`;
      if (res.status !== 503 && res.status !== 404 && res.status !== 429) {
        throw new Error(lastError);
      }
    } catch (err: any) {
      if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
        lastError = `Gemini (${model}) timed out`;
        continue;
      }
      throw err;
    }
  }

  throw new Error(lastError);
}
