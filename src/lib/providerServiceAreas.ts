import type { ProviderServiceArea, Technician } from './types';

export function validateProviderServiceAreas(value: unknown): ProviderServiceArea[] {
  if (!Array.isArray(value)) throw new Error('Service area settings are invalid.');
  const areas = value.map((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error('Each service area must be a valid entry.');
    }
    const record = item as Record<string, unknown>;
    if (
      typeof record.id !== 'string' || !record.id.trim() ||
      typeof record.city !== 'string' ||
      typeof record.locality !== 'string' ||
      typeof record.postalCode !== 'string' ||
      typeof record.isPrimary !== 'boolean'
    ) {
      throw new Error('Complete the service area details and primary selection.');
    }
    const area: ProviderServiceArea = {
      id: record.id.trim(),
      city: record.city.trim(),
      locality: record.locality.trim(),
      postalCode: record.postalCode.trim(),
      isPrimary: record.isPrimary,
    };
    if (area.id.length > 100 || area.city.length > 80 || area.locality.length > 80) {
      throw new Error('Service area names are too long.');
    }
    if (!area.city && !area.locality && !area.postalCode) {
      throw new Error('Enter a city, locality, or PIN code for each service area.');
    }
    if (area.postalCode && !/^\d{6}$/.test(area.postalCode)) {
      throw new Error('Enter a valid 6-digit PIN code.');
    }
    return area;
  });

  const ids = new Set<string>();
  const pins = new Set<string>();
  const names = new Set<string>();
  for (const area of areas) {
    if (ids.has(area.id)) throw new Error('Service area entries must have unique IDs.');
    ids.add(area.id);
    const pin = normalize(area.postalCode);
    const name = `${normalize(area.city)}|${normalize(area.locality)}`;
    if (pin && pins.has(pin)) throw new Error('A service area with this PIN code already exists.');
    if (name !== '|' && names.has(name)) throw new Error('This city and locality are already configured.');
    if (pin) pins.add(pin);
    if (name !== '|') names.add(name);
  }

  if (areas.length && areas.filter((area) => area.isPrimary).length !== 1) {
    throw new Error('Choose exactly one primary service area.');
  }
  return areas;
}

export function parseProviderServiceAreas(value: unknown): ProviderServiceArea[] | undefined {
  try {
    return validateProviderServiceAreas(value);
  } catch {
    return undefined;
  }
}

export function getServiceAreaLabel(area: ProviderServiceArea): string {
  return [area.locality, area.city, area.postalCode].filter(Boolean).join(', ');
}

export function matchesServiceAreaAddress(
  technician: Pick<Technician, 'area' | 'serviceAreas'>,
  address: string
): boolean {
  const areas = technician.serviceAreas;
  const locations = areas?.length
    ? areas.map((area) => area.postalCode || area.locality || area.city)
    : technician.area.split(/\s*(?:,|&|\/|\band\b)\s*/i).filter(Boolean);
  if (!locations.length) return true;
  const normalizedAddress = normalize(address);
  return locations.some((location) =>
    containsLocation(normalizedAddress, normalize(location))
  );
}

export function matchesServiceAreaQuery(area: ProviderServiceArea, query: string): boolean {
  const normalizedQuery = normalize(query);
  return [area.city, area.locality, area.postalCode]
    .filter(Boolean)
    .some((value) => normalize(value).includes(normalizedQuery) || normalizedQuery.includes(normalize(value)));
}

function normalize(value: string): string {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, ' ');
}

function containsLocation(address: string, location: string): boolean {
  if (!location) return false;
  return ` ${address} `.includes(` ${location} `);
}
