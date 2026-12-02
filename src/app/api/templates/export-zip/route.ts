import fsp from 'fs/promises';
import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Asset } from '@/models/Asset';
import { buildZipBuffer, ZipEntryInput } from '@/lib/zipBuilder';
import { resolveAssetAbsolutePath } from '@/lib/storage';
import { isValidAuthenticatedUserId, ownerIdFilter } from '../_helpers';

export const dynamic = 'force-dynamic';

const MAX_ZIP_BYTES = 100 * 1024 * 1024; // 100 MB safety cap

export async function POST(req: Request) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const assetIds: string[] = Array.isArray(body?.assetIds) ? body.assetIds : [];
    const validIds = assetIds
      .filter((id) => mongoose.Types.ObjectId.isValid(id))
      .slice(0, 25);

    if (validIds.length === 0) {
      return NextResponse.json({ error: 'Select at least one completed export asset.' }, { status: 400 });
    }

    const assets = await Asset.find({
      _id: { $in: validIds },
      ownerId: ownerIdFilter(user.userId),
      deletedAt: null,
    }).lean();

    const entries: ZipEntryInput[] = [];
    let totalBytes = 0;

    for (const a of assets) {
      const ext = (a.technicalMetadata?.fileFormat || 'bin').toLowerCase();
      const safeName = `${a.name.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 48) || 'file'}-${String(a._id).slice(-4)}.${ext}`;

      if (a.objectKey) {
        const abs = resolveAssetAbsolutePath(a.objectKey);
        const buf = await fsp.readFile(/*turbopackIgnore: true*/ abs).catch(() => null);
        if (buf) {
          totalBytes += buf.length;
          if (totalBytes > MAX_ZIP_BYTES) {
            return NextResponse.json(
              { error: 'Selected files exceed the 100 MB ZIP bundle safety limit.' },
              { status: 400 }
            );
          }
          entries.push({ filename: safeName, data: buf });
        }
      } else if (a.textContent) {
        const buf = Buffer.from(a.textContent, 'utf8');
        totalBytes += buf.length;
        entries.push({ filename: safeName, data: buf });
      }
    }

    if (entries.length === 0) {
      return NextResponse.json({ error: 'No readable export files found.' }, { status: 404 });
    }

    const zipBuf = buildZipBuffer(entries);
    return new NextResponse(new Uint8Array(zipBuf), {
      status: 200,
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': 'attachment; filename="clipflow-exports.zip"',
        'Content-Length': String(zipBuf.length),
      },
    });
  } catch (err: any) {
    console.error('Export ZIP error:', err);
    return NextResponse.json({ error: 'Failed to build ZIP bundle' }, { status: 500 });
  }
}
