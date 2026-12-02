import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Reference } from '@/models/Reference';
import { ReferenceCollection } from '@/models/ReferenceCollection';
import { assertWorkspaceAccess, isValidAuthenticatedUserId, ownerIdFilter } from '../_helpers';

export const dynamic = 'force-dynamic';

const CreateCollectionSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000).optional().default(''),
  workspaceId: z.string().optional(),
  coverImageUrl: z.string().trim().optional(),
});

const PatchCollectionSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(1000).optional(),
  isFavorite: z.boolean().optional(),
  archivedAt: z.string().nullable().optional(),
});

export async function POST(req: Request) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const parsed = CreateCollectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid collection data' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const wsCheck = await assertWorkspaceAccess(user.userId, data.workspaceId);
    if (!wsCheck.valid) {
      return NextResponse.json({ error: 'Unauthorized workspace access' }, { status: 403 });
    }

    const col = await ReferenceCollection.create({
      ownerId: user.userId,
      workspaceId: data.workspaceId && data.workspaceId !== 'all' ? data.workspaceId : undefined,
      name: data.name,
      description: data.description,
      coverImageUrl: data.coverImageUrl,
    });

    return NextResponse.json({ data: col }, { status: 201 });
  } catch (err: any) {
    console.error('Create collection error:', err);
    return NextResponse.json({ error: 'Failed to create collection' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const parsed = PatchCollectionSchema.safeParse(body);
    if (!parsed.success || !mongoose.Types.ObjectId.isValid(parsed.data.id)) {
      return NextResponse.json({ error: 'Invalid collection update' }, { status: 400 });
    }

    const { id, ...updates } = parsed.data;
    const updated = await ReferenceCollection.findOneAndUpdate(
      { _id: id, ownerId: ownerIdFilter(user.userId) },
      { $set: updates },
      { new: true }
    );
    if (!updated) {
      return NextResponse.json({ error: 'Collection not found' }, { status: 404 });
    }
    return NextResponse.json({ data: updated });
  } catch (err: any) {
    console.error('Update collection error:', err);
    return NextResponse.json({ error: 'Failed to update collection' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    await connectDB();
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id') || '';
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Collection not found' }, { status: 404 });
    }

    const ownerFilter = ownerIdFilter(user.userId);
    const deleted = await ReferenceCollection.findOneAndDelete({ _id: id, ownerId: ownerFilter });
    if (!deleted) {
      return NextResponse.json({ error: 'Collection not found' }, { status: 404 });
    }

    // Deleting a collection never deletes references or physical assets
    await Reference.updateMany(
      { ownerId: ownerFilter, collectionIds: id },
      { $pull: { collectionIds: id } }
    );

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('Delete collection error:', err);
    return NextResponse.json({ error: 'Failed to delete collection' }, { status: 500 });
  }
}
