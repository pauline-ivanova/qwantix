const DEFAULT_OG_PATH = '/images/og-image.jpg';

export function getDefaultOgPath(): string {
  return DEFAULT_OG_PATH;
}

export function getBlogCoverPath(lang: string, slug: string): string {
  return `/images/covers/blog/${lang}/${slug}.webp`;
}

export function getServiceCoverPath(lang: string, slug: string): string {
  return `/images/covers/service/${lang}/${slug}.webp`;
}

export function getAbsoluteAssetUrl(assetPath: string, baseUrl = 'https://www.qwantix.agency'): string {
  if (assetPath.startsWith('http')) {
    return assetPath;
  }
  return `${baseUrl}${assetPath.startsWith('/') ? '' : '/'}${assetPath}`;
}
