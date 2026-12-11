export type GreetingPeriod = 'Good Morning' | 'Good Afternoon' | 'Good Evening';

export function getGreetingPeriod(hour: number): GreetingPeriod {
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export function getProviderGreetingName(providerName?: string | null): string {
  return providerName?.trim() || 'there';
}
