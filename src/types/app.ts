import { lookupLabel } from '@/i18n';

// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
/** A raw record URL (applookup reference). NEVER render this directly
 *  in JSX — it is a URL, not a display value. Show the enriched `*Name`
 *  field or resolve it via the entity map instead. Assignable to/from
 *  string everywhere; the `& {}` keeps the alias NAME visible in tsc
 *  error messages (a plain primitive alias gets normalized away). */
export type RecordUrl = string & {};
export type GeoLocation = { lat: number; long: number; info?: string };
/** A geo value as the REST API takes it on WRITE: `info` is required there
 *  (400 illegal_field_value "must contain the key 'info'" without it). A point
 *  nobody named — the device's position, a map click — is named by its
 *  coordinates. Every write path calls this (service, public client); anything
 *  that is not a point passes through untouched. */
export function geoForWire(v: unknown): unknown {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
  const g = v as { lat?: unknown; long?: unknown; info?: unknown };
  if (typeof g.lat !== 'number' || typeof g.long !== 'number') return v;
  if (typeof g.info === 'string' && g.info.trim()) return v;
  return { ...g, info: `${g.lat.toFixed(5)}, ${g.long.toFixed(5)}` };
}

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface Zeltgruppen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    gruppenname?: string;
    beschreibung?: string;
  };
}

export interface Anmeldungen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    vorname?: string;
    nachname?: string;
    strasse?: string;
    hausnummer?: string;
    postleitzahl?: string;
    ort?: string;
    telefon?: string;
    email?: string;
    verbindlich_bestaetigt?: boolean;
  };
}

export interface Kinder {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    anmeldung?: RecordUrl; // applookup -> URL zu 'Anmeldungen' Record
    kind_vorname?: string;
    kind_nachname?: string;
    geburtsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    tshirt_groesse?: LookupValue;
    schwimmer?: boolean;
    allergien_medikamente?: string;
    wunschgruppe?: RecordUrl; // applookup -> URL zu 'Zeltgruppen' Record
    notfall_vorname?: string;
    notfall_nachname?: string;
    notfall_telefon?: string;
    notfall_beziehung?: string;
  };
}

export const APP_IDS = {
  ZELTGRUPPEN: '6b12ea0cb5e5bd290a547074',
  ANMELDUNGEN: '6b12ea0fe502383bf4f8884e',
  KINDER: '6b12ea10ce32aa7916aa7815',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'kinder': {
    tshirt_groesse: [{ key: "groesse_116", get label() { return lookupLabel('kinder', 'tshirt_groesse', "groesse_116") ?? "116"; } }, { key: "groesse_128", get label() { return lookupLabel('kinder', 'tshirt_groesse', "groesse_128") ?? "128"; } }, { key: "groesse_140", get label() { return lookupLabel('kinder', 'tshirt_groesse', "groesse_140") ?? "140"; } }, { key: "groesse_152", get label() { return lookupLabel('kinder', 'tshirt_groesse', "groesse_152") ?? "152"; } }, { key: "groesse_164", get label() { return lookupLabel('kinder', 'tshirt_groesse', "groesse_164") ?? "164"; } }, { key: "groesse_s", get label() { return lookupLabel('kinder', 'tshirt_groesse', "groesse_s") ?? "S"; } }, { key: "groesse_m", get label() { return lookupLabel('kinder', 'tshirt_groesse', "groesse_m") ?? "M"; } }, { key: "groesse_l", get label() { return lookupLabel('kinder', 'tshirt_groesse', "groesse_l") ?? "L"; } }, { key: "groesse_xl", get label() { return lookupLabel('kinder', 'tshirt_groesse', "groesse_xl") ?? "XL"; } }],
  },
};

// Optimistic LookupValue writes: never re-type a label — resolve the schema
// option instead (its label is a locale-aware getter; falls back to the key).
// WRONG: status: { key: 'offen', label: 'Offen' }   (frozen in one language)
// RIGHT: status: lookupOption('<appKey>', 'status', 'offen')
export function lookupOption(app: string, field: string, key: string): LookupValue {
  return LOOKUP_OPTIONS[app]?.[field]?.find(o => o.key === key) ?? { key, label: key };
}

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'zeltgruppen': {
    'gruppenname': 'string/text',
    'beschreibung': 'string/textarea',
  },
  'anmeldungen': {
    'vorname': 'string/text',
    'nachname': 'string/text',
    'strasse': 'string/text',
    'hausnummer': 'string/text',
    'postleitzahl': 'string/text',
    'ort': 'string/text',
    'telefon': 'string/tel',
    'email': 'string/email',
    'verbindlich_bestaetigt': 'bool',
  },
  'kinder': {
    'anmeldung': 'applookup/select',
    'kind_vorname': 'string/text',
    'kind_nachname': 'string/text',
    'geburtsdatum': 'date/date',
    'tshirt_groesse': 'lookup/select',
    'schwimmer': 'bool',
    'allergien_medikamente': 'string/textarea',
    'wunschgruppe': 'applookup/select',
    'notfall_vorname': 'string/text',
    'notfall_nachname': 'string/text',
    'notfall_telefon': 'string/tel',
    'notfall_beziehung': 'string/text',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateZeltgruppen = StripLookup<Zeltgruppen['fields']>;
export type CreateAnmeldungen = StripLookup<Anmeldungen['fields']>;
export type CreateKinder = StripLookup<Kinder['fields']>;