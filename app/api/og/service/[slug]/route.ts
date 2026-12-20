import { NextRequest, NextResponse } from 'next/server';
import { sanitizeSlug } from '@/lib/security';
import { i18n } from '@/i18n.config';
import { getServiceCoverPath } from '@/lib/covers';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> | { slug: string } }
) {
  const resolvedParams = params instanceof Promise ? await params : params;
  const slug = sanitizeSlug(resolvedParams.slug);
  const langParam = request.nextUrl.searchParams.get('lang') || 'en';
  const lang = i18n.locales.includes(langParam as (typeof i18n.locales)[number]) ? langParam : 'en';

  if (!slug) {
    return new NextResponse('Valid slug is required', { status: 400 });
  }

  return NextResponse.redirect(new URL(getServiceCoverPath(lang, slug), request.url), 308);
}
