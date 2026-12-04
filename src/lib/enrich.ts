import type { EnrichedKinder } from '@/types/enriched';
import type { Anmeldungen, Kinder, Zeltgruppen } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { displayPart } from '@/lib/journey/rules';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => displayPart(r.fields[f])).filter(Boolean).join(' ').trim();
}

interface KinderMaps {
  anmeldungenMap: Map<string, Anmeldungen>;
  zeltgruppenMap: Map<string, Zeltgruppen>;
}

export function enrichKinder(
  kinder: Kinder[],
  maps: KinderMaps
): EnrichedKinder[] {
  return kinder.map(r => ({
    ...r,
    anmeldungName: resolveDisplay(r.fields.anmeldung, maps.anmeldungenMap, 'vorname', 'nachname'),
    wunschgruppeName: resolveDisplay(r.fields.wunschgruppe, maps.zeltgruppenMap, 'gruppenname'),
  }));
}
