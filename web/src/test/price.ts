import { screen } from '@testing-library/react';
import { formatPrice } from '@/utils/formatPrice';

const normalise = (value: string) => value.replace(/\s/g, ' ');

const matchesPrice = (amount: number) => (content: string) =>
  normalise(content) === normalise(formatPrice(amount));

export const getByPrice = (amount: number) =>
  screen.getByText(matchesPrice(amount));

export const queryAllByPrice = (amount: number) =>
  screen.queryAllByText(matchesPrice(amount));
