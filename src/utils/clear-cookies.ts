/**
 * Expires all JavaScript-accessible browser cookies for the current host,
 * parent domains, and active path hierarchy.
 */
export function clearAllCookies(): void {
  if (typeof document === 'undefined' || !document.cookie) return;

  const cookies = document.cookie.split(';');
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';

  const pathSegments = pathname.split('/').filter(Boolean);
  const paths = new Set<string>(['/']);
  let currentPath = '';
  for (const segment of pathSegments) {
    currentPath += `/${segment}`;
    paths.add(currentPath);
  }

  const domains = new Set<string>(['']);
  if (hostname) {
    domains.add(hostname);
    domains.add(`.${hostname}`);
    const parts = hostname.split('.');
    if (parts.length > 2) {
      const rootDomain = parts.slice(-2).join('.');
      domains.add(rootDomain);
      domains.add(`.${rootDomain}`);
    }
  }

  const expiry = 'expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0';

  for (const rawCookie of cookies) {
    const eqIndex = rawCookie.indexOf('=');
    const name = (eqIndex > -1 ? rawCookie.slice(0, eqIndex) : rawCookie).trim();
    if (!name) continue;

    for (const path of paths) {
      for (const domain of domains) {
        const domainAttr = domain ? `; domain=${domain}` : '';
        document.cookie = `${name}=; ${expiry}; path=${path}${domainAttr}`;
      }
    }
  }
}
