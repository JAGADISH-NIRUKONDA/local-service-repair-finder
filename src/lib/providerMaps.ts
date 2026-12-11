export function getGoogleMapsSearchUrl(address: unknown): string | null {
  if (typeof address !== 'string') return null;
  const normalizedAddress = address.trim();
  if (!normalizedAddress) return null;

  return 'https://www.google.com/maps/search/?api=1&query=' +
    encodeURIComponent(normalizedAddress);
}
