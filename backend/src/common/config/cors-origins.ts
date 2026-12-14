function parseOrigin(value: string, variableName: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${variableName} must contain absolute HTTP(S) origins`);
  }

  if (
    (url.protocol !== 'http:' && url.protocol !== 'https:') ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      `${variableName} must contain HTTP(S) origins without paths, credentials, queries, or fragments`,
    );
  }

  return url.origin;
}

export function getCorsAllowedOrigins(
  environment: NodeJS.ProcessEnv = process.env,
): string[] | false {
  const origins = new Set<string>();

  if (environment.NODE_ENV !== 'production') {
    origins.add('http://localhost:5173');
  }

  const clientPublicUrl = environment.CLIENT_PUBLIC_URL?.trim();
  if (clientPublicUrl) {
    origins.add(parseOrigin(clientPublicUrl, 'CLIENT_PUBLIC_URL'));
  }

  const additionalOrigins = (environment.CORS_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  for (const origin of additionalOrigins) {
    origins.add(parseOrigin(origin, 'CORS_ORIGINS'));
  }

  return origins.size > 0 ? [...origins] : false;
}
