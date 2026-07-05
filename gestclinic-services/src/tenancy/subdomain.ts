/**
 * Extracts the tenant slug from a request host header.
 *
 * Examples (baseDomain = "localhost"):
 *   clinica-demo.localhost:3000  -> "clinica-demo"
 *   localhost:3000               -> null
 *
 * Examples (baseDomain = "gestclinic.com"):
 *   clinica-demo.gestclinic.com  -> "clinica-demo"
 *   gestclinic.com               -> null
 *   www.gestclinic.com           -> "www" (caller decides if reserved)
 */
export function extractSubdomain(
  host: string | undefined,
  baseDomain: string,
): string | null {
  if (!host) return null;

  // Drop the port and normalise.
  const hostname = host.split(':')[0].trim().toLowerCase();
  if (!hostname) return null;

  // Ignore raw IP addresses (no subdomain concept).
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) return null;

  const base = baseDomain.trim().toLowerCase();
  const suffix = `.${base}`;

  if (hostname === base) return null;

  if (hostname.endsWith(suffix)) {
    const label = hostname.slice(0, -suffix.length);
    // Only the left-most label is the tenant.
    const first = label.split('.')[0];
    return first || null;
  }

  // Fallback: host that is not under the configured base domain but still has
  // a subdomain (e.g. behind a proxy). Treat the first label as the tenant
  // when there are at least 3 labels.
  const labels = hostname.split('.');
  if (labels.length >= 3) return labels[0];

  return null;
}
