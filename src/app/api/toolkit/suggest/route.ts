import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { isGeminiConfigured } from '@/lib/ai/providers/geminiProvider';
import { isValidAuthenticatedUserId } from '../_helpers';

export const dynamic = 'force-dynamic';

const SuggestSchema = z.object({
  topic: z.string().trim().min(2).max(400),
  platform: z.string().trim().optional().default('Instagram Reels / YouTube Shorts'),
});

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || !isValidAuthenticatedUserId(user.userId)) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!isGeminiConfigured() || !apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY is not configured on the server.' },
        { status: 503 }
      );
    }

    const body = await req.json();
    const parsed = SuggestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid prompt' },
        { status: 400 }
      );
    }

    const { topic, platform } = parsed.data;
    const prompt = `Suggest a short-form motion graphic & hook concept for "${topic}" on ${platform}. Return valid JSON with keys: "hookText" (short punchy max 60 chars), "ctaText" (short max 40 chars), "bgColor" (hex #RRGGBB), "textColor" (hex #RRGGBB), "animation" (one of "fade", "slide_up", "pop"), "conceptNote" (1 sentence).`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(20_000),
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.5, responseMimeType: 'application/json' },
        }),
      }
    );

    if (!res.ok) {
      return NextResponse.json({ error: `Gemini returned HTTP ${res.status}` }, { status: 502 });
    }

    const json = await res.json();
    const raw = json?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    let suggestion: Record<string, any> = {};
    try {
      suggestion = JSON.parse(raw);
    } catch {
      suggestion = {};
    }

    return NextResponse.json({
      data: {
        hookText: String(suggestion.hookText || '').slice(0, 120),
        ctaText: String(suggestion.ctaText || '').slice(0, 80),
        bgColor: /^#[0-9a-fA-F]{6}$/.test(suggestion.bgColor || '') ? suggestion.bgColor : '#0c0e13',
        textColor: /^#[0-9a-fA-F]{6}$/.test(suggestion.textColor || '') ? suggestion.textColor : '#ffffff',
        animation: ['fade', 'slide_up', 'pop'].includes(suggestion.animation) ? suggestion.animation : 'fade',
        conceptNote: String(suggestion.conceptNote || ''),
      },
    });
  } catch (err: any) {
    console.error('Toolkit suggest error:', err);
    return NextResponse.json({ error: err?.message || 'Failed to generate suggestion' }, { status: 500 });
  }
}
