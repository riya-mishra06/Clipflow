import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { isGeminiConfigured } from '@/lib/ai/providers/geminiProvider';
import { isValidAuthenticatedUserId } from '../_helpers';

export const dynamic = 'force-dynamic';

const TranslateSchema = z.object({
  text: z.string().trim().min(2).max(12000),
  targetLanguage: z.string().trim().min(2).max(40),
  tone: z.string().trim().optional().default('Natural creator narration'),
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
    const parsed = TranslateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid translation request' },
        { status: 400 }
      );
    }

    const { text, targetLanguage, tone } = parsed.data;
    const prompt = `Translate the following creator script into ${targetLanguage} keeping a "${tone}" style suitable for voiceover narration. Return valid JSON with keys "translatedText" (string) and "notes" (short adaptation note string).\n\nScript:\n${text}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(25_000),
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.3,
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return NextResponse.json(
        { error: `Gemini translation failed (${res.status}): ${errText.slice(0, 160)}` },
        { status: 502 }
      );
    }

    const json = await res.json();
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    let parsedOut: { translatedText?: string; notes?: string } = {};
    try {
      parsedOut = JSON.parse(rawText);
    } catch {
      parsedOut = { translatedText: rawText };
    }

    return NextResponse.json({
      data: {
        translatedText: parsedOut.translatedText || '',
        notes: parsedOut.notes || '',
        provider: 'gemini-2.5-flash',
      },
    });
  } catch (err: any) {
    console.error('Audio translate error:', err);
    return NextResponse.json({ error: err?.message || 'Translation failed' }, { status: 500 });
  }
}
