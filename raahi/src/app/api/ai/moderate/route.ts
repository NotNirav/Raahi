import { NextRequest, NextResponse } from 'next/server';
import { moderatePost } from '@/lib/gemini';
import type { ModeratePostResponse } from '@/types/raahi';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_CONTENT_LENGTH = 10000;

export async function POST(request: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  if (typeof rawBody !== 'object' || rawBody === null || Array.isArray(rawBody)) {
    return NextResponse.json(
      { error: 'Request body must be a JSON object.' },
      { status: 400 }
    );
  }

  const body = rawBody as Record<string, unknown>;
  if (typeof body.content !== 'string' || body.content.trim().length === 0) {
    return NextResponse.json(
      { error: 'Field "content" must be a non-empty string.' },
      { status: 400 }
    );
  }

  if (body.content.length > MAX_CONTENT_LENGTH) {
    return NextResponse.json(
      { error: `Field "content" exceeds maximum length of ${MAX_CONTENT_LENGTH} characters.` },
      { status: 400 }
    );
  }

  try {
    const result: ModeratePostResponse = await moderatePost(body.content);
    return NextResponse.json(result, { status: 200 });
  } catch {
    const fallback: ModeratePostResponse = { allowed: true };
    return NextResponse.json(fallback, { status: 200 });
  }
}
