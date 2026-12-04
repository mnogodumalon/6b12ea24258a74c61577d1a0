import type { Kinder } from './app';

export type EnrichedKinder = Kinder & {
  anmeldungName: string;
  wunschgruppeName: string;
};
