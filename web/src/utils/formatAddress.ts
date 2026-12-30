import type { Address } from '@/types/address';

export function formatAddress({ addressLine, ward, province }: Address): string {
  return [addressLine, ward, province].join(', ');
}
