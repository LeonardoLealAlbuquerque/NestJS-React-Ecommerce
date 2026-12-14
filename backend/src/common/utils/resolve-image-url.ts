import * as path from 'path';

export function resolveImageUrl(raw: string, apiPublicUrl: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return trimmed;
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('data:')) {
    return trimmed;
  }

  const fileName =
    trimmed.includes('/') || trimmed.includes('\\')
      ? path.basename(trimmed)
      : trimmed;
  return `${apiPublicUrl.replace(/\/$/, '')}/pictures/${fileName}`;
}