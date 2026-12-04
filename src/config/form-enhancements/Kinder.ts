// Auto-generated. Per-entity form-enhancements config for "Kinder".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: [{"row": ["kind_vorname", "kind_nachname"]}, "anmeldung", {"row": ["geburtsdatum", "tshirt_groesse"], "cols": "1fr 1fr"}, "wunschgruppe", "schwimmer", {"row": ["notfall_vorname", "notfall_nachname"]}, {"row": ["notfall_telefon", "notfall_beziehung"], "cols": "1fr 1fr"}, "allergien_medikamente"],
  defaults: {},
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
