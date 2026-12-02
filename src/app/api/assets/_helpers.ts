import mongoose from 'mongoose';
import { Workspace } from '@/models/Workspace';
import { AssetCategory, AssetType } from '@/models/Asset';
import { detectUrlInput } from '@/lib/inputDetector';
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
  }).select('_id name');

  if (!ws) return { valid: false };
  return { valid: true, workspaceName: ws.name };
}

export function inferAssetTypes(
  mimeType: string,
  filename = '',
  requestedType?: string
): { assetType: AssetType; category: AssetCategory } {
  const validTypes: AssetType[] = [
    'video',
    'image',
    'audio',
    'external_link',
    'document',
    'text',
    'subtitle',
    'brand',
    'motion',
    'template',
    'other',
  ];

  const ext = filename.toLowerCase().split('.').pop() || '';
  const cleanMime = (mimeType || '').toLowerCase();

  let assetType: AssetType = 'other';
  if (requestedType && validTypes.includes(requestedType as AssetType)) {
    assetType = requestedType as AssetType;
  } else if (['srt', 'vtt', 'ass', 'ssa'].includes(ext) || cleanMime.includes('subrip') || cleanMime === 'text/vtt') {
    assetType = 'subtitle';
  } else if (ext === 'gif' || ext === 'lottie' || cleanMime === 'image/gif' || cleanMime === 'application/lottie+json') {
    assetType = 'motion';
  } else if (cleanMime.startsWith('video/')) {
    assetType = 'video';
  } else if (cleanMime.startsWith('audio/')) {
    assetType = 'audio';
  } else if (cleanMime.startsWith('image/')) {
    assetType = 'image';
  } else if (
    cleanMime === 'application/pdf' ||
    cleanMime.includes('wordprocessingml') ||
    cleanMime === 'text/csv' ||
    cleanMime === 'application/csv' ||
    ['pdf', 'docx', 'csv', 'xlsx'].includes(ext)
  ) {
    assetType = 'document';
  } else if (cleanMime.startsWith('text/') || ['txt', 'md'].includes(ext)) {
    assetType = 'text';
  } else if (['zip', 'json'].includes(ext) || cleanMime === 'application/json' || cleanMime.includes('zip')) {
    assetType = 'other';
  }

  let category: AssetCategory = 'other';
  if (assetType === 'video' || assetType === 'motion') category = 'video';
  else if (assetType === 'audio') category = 'audio';
  else if (assetType === 'image' || assetType === 'brand') category = 'image';
  else if (assetType === 'subtitle') category = 'transcript';
  else if (assetType === 'document' || assetType === 'text') category = 'document';

  return { assetType, category };
}

export async function inspectExternalUrlMetadata(rawUrl: string): Promise<{
  finalUrl: string;
  platform: string;
  title: string;
  description: string;
  thumbnailUrl?: string;
  fetchWarning?: string;
}> {
  const detected = detectUrlInput(rawUrl);
  const platform = detected.platform || 'website';

  try {
    const { response, finalUrl } = await safeFetchWithRedirects(rawUrl);
    if (!response.ok) {
      return {
        finalUrl,
        platform,
        title: '',
        description: '',
        fetchWarning: `Metadata request returned HTTP ${response.status}. You can enter details manually.`,
      };
    }

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('text/html') && !contentType.includes('application/xhtml+xml')) {
      return {
        finalUrl,
        platform,
        title: '',
        description: '',
        fetchWarning: 'URL points directly to a resource; saved as external link without downloading media.',
      };
    }

    const reader = response.body?.getReader();
    if (!reader) {
      return { finalUrl, platform, title: '', description: '' };
    }

    const chunks: Uint8Array[] = [];
    let total = 0;
    const MAX_BYTES = 512 * 1024;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > MAX_BYTES) {
          await reader.cancel().catch(() => {});
          break;
        }
        chunks.push(value);
      }
    }

    const html = Buffer.concat(chunks).toString('utf8');
    const ogTitle =
      html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
      html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ||
      '';
    const ogDesc =
      html.match(/<meta[^>]+(?:property|name)=["'](?:og:description|description)["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
      '';
    const ogImage =
      html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1] || '';

    return {
      finalUrl,
      platform,
      title: ogTitle.replace(/\s+/g, ' ').trim().slice(0, 150),
      description: ogDesc.replace(/\s+/g, ' ').trim().slice(0, 500),
      thumbnailUrl: ogImage.trim() || undefined,
    };
  } catch (err: any) {
    return {
      finalUrl: rawUrl,
      platform,
      title: '',
      description: '',
      fetchWarning: err?.message || 'Could not fetch remote metadata automatically. Enter details manually.',
    };
  }
}
