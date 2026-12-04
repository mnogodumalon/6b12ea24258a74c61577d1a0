/**
 * Required-field messages — WRITTEN BY THE BUILD AGENT, never by a heuristic.
 *
 * The layer knows two things about an empty required field: that it is
 * required and what its label is. Out of that it can only say „„Anreise" ist
 * ein Pflichtfeld". What the person should do instead („Bitte einen Gast
 * auswählen.") is meaning, and meaning is the agent's: the Phase-2 orchestrator
 * writes one short instruction per required field — what is needed, not why — to
 * `.intents-staging/messages.json`, the integration step validates it against
 * the app metadata and renders it into the block below. Scaffold updates keep
 * the block. Do not edit outside the markers.
 *
 * Every door reads this and nothing else: `useStepForm` (flows and public
 * pages), the generated {Entity}Dialog and the public form's server-error line.
 * A field without a sentence falls back to the label sentence — never to a
 * bare „Dieses Feld ist erforderlich".
 *
 * Required fields per entity (from the base view):
 *   - zeltgruppen: gruppenname (Gruppenname)
 *   - anmeldungen: vorname (Vorname), nachname (Nachname), strasse (Straße), hausnummer (Hausnummer), postleitzahl (Postleitzahl), ort (Ort), telefon (Telefon), email (E-Mail), verbindlich_bestaetigt (Ich habe meine Angaben geprüft und melde verbindlich an.)
 *   - kinder: anmeldung (Anmeldung), kind_vorname (Vorname des Kindes), kind_nachname (Nachname des Kindes), geburtsdatum (Geburtsdatum), tshirt_groesse (T-Shirt-Größe), wunschgruppe (Wunschgruppe), notfall_vorname (Vorname des Notfallkontakts), notfall_nachname (Nachname des Notfallkontakts), notfall_telefon (Telefon des Notfallkontakts), notfall_beziehung (Beziehung zum Kind)
 */
import { t, tx } from '@/i18n';
import { labelOf, type EntityKey } from './rules';

/** The writable fields of each entity — the keys a message may address (generated). */
export interface MessageFields {
  "zeltgruppen": "gruppenname" | "beschreibung";
  "anmeldungen": "vorname" | "nachname" | "strasse" | "hausnummer" | "postleitzahl" | "ort" | "telefon" | "email" | "verbindlich_bestaetigt";
  "kinder": "anmeldung" | "kind_vorname" | "kind_nachname" | "geburtsdatum" | "tshirt_groesse" | "schwimmer" | "allergien_medikamente" | "wunschgruppe" | "notfall_vorname" | "notfall_nachname" | "notfall_telefon" | "notfall_beziehung";
}
export type MessageFieldKey<E extends EntityKey> = E extends keyof MessageFields ? MessageFields[E] : never;

export const REQUIRED_MESSAGES: { [E in EntityKey]?: Partial<Record<MessageFieldKey<E>, string>> } = {
  // <custom:messages>
  zeltgruppen: { gruppenname: "Bitte den Gruppennamen eingeben." },
  anmeldungen: { vorname: "Bitte den Vornamen eingeben.", nachname: "Bitte den Nachnamen eingeben.", strasse: "Bitte die Straße eingeben.", hausnummer: "Bitte die Hausnummer eingeben.", postleitzahl: "Bitte die Postleitzahl eingeben.", ort: "Bitte den Ort eingeben.", telefon: "Bitte eine Telefonnummer eingeben.", email: "Bitte eine E-Mail-Adresse eingeben.", verbindlich_bestaetigt: "Bitte die verbindliche Anmeldung bestätigen." },
  kinder: { anmeldung: "Bitte die Angaben der Erziehungsberechtigten hinterlegen.", kind_vorname: "Bitte den Vornamen des Kindes eingeben.", kind_nachname: "Bitte den Nachnamen des Kindes eingeben.", geburtsdatum: "Bitte das Geburtsdatum wählen.", tshirt_groesse: "Bitte eine T-Shirt-Größe wählen.", wunschgruppe: "Bitte eine Wunschgruppe wählen.", notfall_vorname: "Bitte den Vornamen des Notfallkontakts eingeben.", notfall_nachname: "Bitte den Nachnamen des Notfallkontakts eingeben.", notfall_telefon: "Bitte die Telefonnummer des Notfallkontakts eingeben.", notfall_beziehung: "Bitte die Beziehung zum Kind eingeben." },
  // </custom:messages>
};

/** The sentence shown when `key` of `entity` is required and empty — the
 *  agent's own text (translated at runtime like every page string), else the
 *  label sentence. Call it while rendering, not at module scope. */
export function requiredMessage(entity: EntityKey, key: string): string {
  const own = (REQUIRED_MESSAGES as Record<string, Record<string, string | undefined> | undefined>)[entity]?.[key];
  if (own && own.trim()) return tx(own);
  return t('v_required', { label: labelOf(entity, key) });
}

/** True when the agent wrote a sentence for the field. */
export function hasOwnMessage(entity: EntityKey, key: string): boolean {
  const own = (REQUIRED_MESSAGES as Record<string, Record<string, string | undefined> | undefined>)[entity]?.[key];
  return Boolean(own && own.trim());
}
