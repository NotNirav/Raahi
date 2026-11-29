import { NextRequest, NextResponse } from 'next/server';
import { transcribeAudio } from '@/lib/gemini';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BASE64_LENGTH = 6_000_000; // ~4.5 MB of audio
const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English (India)',
  hi: 'Hindi',
  mr: 'Marathi',
};

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }
  if (typeof body !== 'object' || body === null) {
    return NextResponse.json({ error: 'Body must be an object.' }, { status: 400 });
  }
  const { audio, mimeType, lang } = body as Record<string, unknown>;
  if (typeof audio !== 'string' || audio.length === 0 || audio.length > MAX_BASE64_LENGTH) {
    return NextResponse.json({ error: 'Field "audio" missing or too large.' }, { status: 400 });
  }
  const mime = typeof mimeType === 'string' && mimeType.startsWith('audio/') ? mimeType.split(';')[0] : 'audio/webm';
  const hint = LANGUAGE_NAMES[typeof lang === 'string' ? lang : 'en'] ?? LANGUAGE_NAMES.en;

  const text = await transcribeAudio(audio, mime, hint);
  if (text === null) {
    return NextResponse.json({ error: 'Transcription unavailable.' }, { status: 503 });
  }
  return NextResponse.json({ text });
}
