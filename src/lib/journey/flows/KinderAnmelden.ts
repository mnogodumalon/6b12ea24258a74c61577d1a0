/**
 * useKinderAnmeldenFlow — the plumbing of the flow « Kinder anmelden », generated from the plan.
 *
 * Writes `anmeldungen`: asks `vorname`, `nachname`, `strasse`, `hausnummer`, `postleitzahl`, `ort`, `telefon`, `email`, `verbindlich_bestaetigt`.
Writes `kinder` SEVERAL times — one record per entry of `flow.lists.kinder`; the form is the editor of one entry: asks `kind_vorname`, `kind_nachname`, `geburtsdatum`, `tshirt_groesse`, `schwimmer`, `allergien_medikamente`, `wunschgruppe`, `notfall_vorname`, `notfall_nachname`, `notfall_telefon`, `notfall_beziehung`; links `anmeldung` ← the created `anmeldungen`.
 * The hook OWNS: the form(s) with exactly these fields and the plan's required
 * ingredients, one record search per picked field (columns and filter from
 * the plan), and the submit plan with its fixed and derived values. A page
 * that only calls `flow.submit.run()` cannot write a field the plan does not
 * know — there is no way to spell it.
 *
 * YOU decide what a person notices, through the options:
 *   steps     which wizard step asks which field (default: one step per pick,
 *             then one for the typed fields, then "Prüfen" = step 4)
 *   items     how a search hit is displayed per pick (title, subtitle, status …)
 *   initial   prefills for typed fields
 *   messages  the sentence for an empty required field, per field
 *
 *   Lists (several records of one entity per run): `flow.lists.<key>` holds the
 *   entries — `add()` validates the editor form and takes its values as one more
 *   record, `remove(id)`, `edit(id)` (back into the editor), `entries`, `count`.
 *   Render the editor's fields INSIDE <ListEntries list={flow.lists.<key>}> (the
 *   block adds „Hinzufügen“ and the entry list); „Weiter“ on that step takes a
 *   filled editor as one more entry and needs at least one entry.
 *
 *   const flow = useKinderAnmeldenFlow({
 *     steps: { wunschgruppe: 1, vorname: 2, nachname: 2, strasse: 2, hausnummer: 2, postleitzahl: 2, ort: 2, telefon: 2, email: 2, verbindlich_bestaetigt: 2, kind_vorname: 3, kind_nachname: 3, geburtsdatum: 3, tshirt_groesse: 3, schwimmer: 3, allergien_medikamente: 3, notfall_vorname: 3, notfall_nachname: 3, notfall_telefon: 3, notfall_beziehung: 3 },
 *     items: { wunschgruppe: r => ({ id: r.id, title: fieldText(r, 'gruppenname') }) },
 *   });
 *   <IntentWizardShell forms={flow.forms} draftKey={flow.draftKey} …>
 *     <EntitySelectStep {...flow.picks.wunschgruppe.select} {...flow.pick('wunschgruppe')} />
 *     <Bound form={flow.forms.anmeldungen} name="vorname" />
 *     <Bound form={flow.forms.anmeldungen} name="nachname" />
 *     <Bound form={flow.forms.anmeldungen} name="strasse" />
 *     <Bound form={flow.forms.anmeldungen} name="hausnummer" />
 *     <Bound form={flow.forms.anmeldungen} name="postleitzahl" />
 *     <Bound form={flow.forms.anmeldungen} name="ort" />
 *     <Bound form={flow.forms.anmeldungen} name="telefon" />
 *     <Bound form={flow.forms.anmeldungen} name="email" />
 *     <Bound form={flow.forms.anmeldungen} name="verbindlich_bestaetigt" />
 *     <ListEntries list={flow.lists.kinder}><Bound form={flow.forms.kinder} name="kind_vorname" /><Bound form={flow.forms.kinder} name="kind_nachname" /><Bound form={flow.forms.kinder} name="geburtsdatum" /><Bound form={flow.forms.kinder} name="tshirt_groesse" /><Bound form={flow.forms.kinder} name="schwimmer" /><Bound form={flow.forms.kinder} name="allergien_medikamente" /><Bound form={flow.forms.kinder} name="notfall_vorname" /><Bound form={flow.forms.kinder} name="notfall_nachname" /><Bound form={flow.forms.kinder} name="notfall_telefon" /><Bound form={flow.forms.kinder} name="notfall_beziehung" /></ListEntries>
 *     <StepNav onNext={() => flow.validateStep(n)} />
 *     {!flow.submit.done && <SummaryStep forms={flow.formList} submit={flow.submit} />}
 *     {flow.submit.result && <SuccessStep result={flow.submit.result} forms={flow.formList} submit={flow.submit} />}
 *   </IntentWizardShell>
 */
import { useEffect, useRef, useState } from 'react';
import { readJourneyExtra, writeJourneyExtra } from '@/lib/journey/draft';
import { DOOR_PARENTS, nounOne } from '@/config/plan';
import { syncDoorsAfterWrite } from '@/lib/publicDoors';
import {
  useStepForm, useJourneySubmit, useRecordSearch,
  fieldText, fieldLookup, fieldLookups, fieldNumber, fieldDate, fieldRef,
  todayIso, nowIso, isEmptyValue, policyFixedValue, withPickPolicy, usePolicyVersion,  type StepForm, type JourneyRecord, type RefContext, type SelectItemLike, type FormValues, type PlanStep, type PlanContext, type SummaryItem,} from '@/lib/journey';
import { servicePort } from '@/services/journeyPort';
import { readOnly } from '@/lib/journey/port';
import { pickHint, whereSentence, type PickWhere } from '@/lib/journey/policy';
import { labelOf, optionsOf, type EntityKey } from '@/lib/journey/rules';
import { entityLabel } from '@/lib/journey/rules';

export type KinderAnmeldenFieldKey = 'allergien_medikamente' | 'email' | 'geburtsdatum' | 'hausnummer' | 'kind_nachname' | 'kind_vorname' | 'nachname' | 'notfall_beziehung' | 'notfall_nachname' | 'notfall_telefon' | 'notfall_vorname' | 'ort' | 'postleitzahl' | 'schwimmer' | 'strasse' | 'telefon' | 'tshirt_groesse' | 'verbindlich_bestaetigt' | 'vorname' | 'wunschgruppe';

export interface KinderAnmeldenForms {
  anmeldungen: StepForm<'anmeldungen'>;
  kinder: StepForm<'kinder'>;
}

// Alias so the option generics stay readable.
type Key = KinderAnmeldenFieldKey;

export interface KinderAnmeldenFlowOptions {
  /** field → wizard step that asks it; drives „Ändern“ links and answer chips. */
  steps?: Partial<Record<Key, number>>;
  initial?: Partial<Record<Key, unknown>>;
  messages?: Partial<Record<Key, string>>;
  /** How a search hit reads — the card's title/subtitle/status per pick. */
  items?: {
    wunschgruppe?: (record: JourneyRecord, ctx: RefContext) => SelectItemLike;
  };
  /** A page-side narrowing per pick, on top of the plan's filter (J-3): the
   *  questions of the picked event, the open ones — `r => fieldRef(r, 'veranstaltung') === eventId`. */
  where?: {
    wunschgruppe?: (record: JourneyRecord) => boolean;
  };
  /** The plan's checks BEFORE the write (custom-block spec, step 2: they had no way into the send — the page may
   *  not call useJourneySubmit next to its hook): fresh reads, the sentence that refuses, or null. */
  check?: (ctx: PlanContext) => Promise<string | null | undefined> | string | null | undefined;
}

/** One entry of a list the flow creates several records from (`flow.lists.<key>`). */
export interface ListEntry { id: string; values: FormValues; labels: Record<string, string>; rows: SummaryItem[] }

const DEFAULT_STEPS: Record<string, number> = {"allergien_medikamente": 3, "email": 2, "geburtsdatum": 3, "hausnummer": 2, "kind_nachname": 3, "kind_vorname": 3, "nachname": 2, "notfall_beziehung": 3, "notfall_nachname": 3, "notfall_telefon": 3, "notfall_vorname": 3, "ort": 2, "postleitzahl": 2, "schwimmer": 3, "strasse": 2, "telefon": 2, "tshirt_groesse": 3, "verbindlich_bestaetigt": 2, "vorname": 2, "wunschgruppe": 1};
/** The door a page of this flow reads through — one stable object, no write on it. */
const flowReadPort = readOnly(servicePort);

export const KINDERANMELDEN_REVIEW_STEP = 4;

function fromPick<T>(pick: { recordOf(id: string): JourneyRecord | undefined }, form: StepForm, field: string, read: (r: JourneyRecord) => T): T | undefined {
  const id = form.get(field);
  const rec = typeof id === 'string' && id ? pick.recordOf(id) : undefined;
  return rec ? read(rec) : undefined;
}
// local calendar day — the ISO-string of a Date is UTC and flips the date in the evening (J-7)
function isoDaysFromToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Returns T, not Partial<T>: a Record's index signature is already "maybe
// absent", and Partial<Record<string, string>> does not assign to the
// Record<string, string> useStepForm wants (tsc, live 23.09.2026 — eight
// errors, one per hook, caught only in the sandbox build).
function only<T extends Record<string, unknown>>(obj: T | undefined, keys: string[]): T | undefined {
  if (!obj) return undefined;
  const out: Record<string, unknown> = {};
  for (const k of keys) if (k in obj) out[k] = obj[k];
  return out as T;
}

function hasValues(form: StepForm): boolean {
  return form.keys.some(k => !isEmptyValue(form.values[k]));
}

export function useKinderAnmeldenFlow(options: KinderAnmeldenFlowOptions = {}) {
  const steps = { ...DEFAULT_STEPS, ...(options.steps ?? {}) } as Record<string, number>;
  const anmeldungen = useStepForm('anmeldungen', {
    fields: ["vorname", "nachname", "strasse", "hausnummer", "postleitzahl", "ort", "telefon", "email", "verbindlich_bestaetigt"],
    steps: only(steps, ["vorname", "nachname", "strasse", "hausnummer", "postleitzahl", "ort", "telefon", "email", "verbindlich_bestaetigt"]) as Record<string, number>,
    initial: only(options.initial as FormValues | undefined, ["vorname", "nachname", "strasse", "hausnummer", "postleitzahl", "ort", "telefon", "email", "verbindlich_bestaetigt"]),
    messages: only(options.messages as Record<string, string> | undefined, ["vorname", "nachname", "strasse", "hausnummer", "postleitzahl", "ort", "telefon", "email", "verbindlich_bestaetigt"]),
  });
  const kinder = useStepForm('kinder', {
    fields: ["kind_vorname", "kind_nachname", "geburtsdatum", "tshirt_groesse", "schwimmer", "allergien_medikamente", "wunschgruppe", "notfall_vorname", "notfall_nachname", "notfall_telefon", "notfall_beziehung"],
    steps: only(steps, ["kind_vorname", "kind_nachname", "geburtsdatum", "tshirt_groesse", "schwimmer", "allergien_medikamente", "wunschgruppe", "notfall_vorname", "notfall_nachname", "notfall_telefon", "notfall_beziehung"]) as Record<string, number>,
    initial: only(options.initial as FormValues | undefined, ["kind_vorname", "kind_nachname", "geburtsdatum", "tshirt_groesse", "schwimmer", "allergien_medikamente", "wunschgruppe", "notfall_vorname", "notfall_nachname", "notfall_telefon", "notfall_beziehung"]),
    messages: only(options.messages as Record<string, string> | undefined, ["kind_vorname", "kind_nachname", "geburtsdatum", "tshirt_groesse", "schwimmer", "allergien_medikamente", "wunschgruppe", "notfall_vorname", "notfall_nachname", "notfall_telefon", "notfall_beziehung"]),
  });
  const [kinderEntries, setKinderEntries] = useState<ListEntry[]>(() => readJourneyExtra<ListEntry[]>('kinder-anmelden', 'list:kinder') ?? []);
  useEffect(() => { writeJourneyExtra('kinder-anmelden', 'list:kinder', kinderEntries.length ? kinderEntries : null); }, [kinderEntries]);
  const forms: KinderAnmeldenForms = { anmeldungen, kinder };
  // the editor of a list is not a record of its own: the review and the success
  // page read the entries (PlanStep.review), never the half-filled editor
  const formList: StepForm[] = [anmeldungen];
  const allForms: StepForm[] = [anmeldungen, kinder];
  // The owner's rules after the build (intent-policies.json): a fixed value
  // for a field this flow sets itself, a narrower or wider pick — read at
  // render time, so a change works on the running application.
  usePolicyVersion();
  const searches = {
    wunschgruppe: useRecordSearch(servicePort, 'zeltgruppen', withPickPolicy('wunschgruppe', {
      searchFields: ["gruppenname", "beschreibung"] as never,
      where: options.where?.wunschgruppe,
      toItem: options.items?.wunschgruppe as never,
      claim: 'kinder.wunschgruppe',
    })),
  };
  // Whether a pick offers „Neu anlegen“ is the plan's call: off for the record
  // this flow changes, for multi picks, for a catalogue entity and for an
  // entity with its own flow. The page spreads `.select` and writes no `create=`.
  // what the person sees under the search field: the rule that narrows the
  // pick (the owner's, else the plan's) — and the link that changes it
  const hintFor = (key: string, entity: EntityKey, planned: PickWhere | null) => pickHint(key, planned,
    w => whereSentence(w, f => labelOf(entity, f), (f, v) => optionsOf(entity, f).find(o => o.key === String(v))?.label ?? String(v)),
    `#/verwaltung/anwendung?line=intent:kinder-anmelden:read:${entity}`);
  const picks = {
    wunschgruppe: { ...searches.wunschgruppe, select: { ...searches.wunschgruppe.select, create: false as boolean, hint: hintFor('wunschgruppe', 'zeltgruppen', null as PickWhere | null) } },
  };

  // Lists — several records of one entity in one run („ein paar Termine“): the
  // editor form takes one entry at a time, `add()` validates it and puts it on
  // the list, the plan creates one record per entry (02.11.2026: the wish said
  // several, the flow made exactly one and nobody reported the difference)
  const lists = {
    kinder: {
      entries: kinderEntries,
      count: kinderEntries.length,
      label: nounOne('kinder', entityLabel('kinder')),
      /** Validates the editor and takes its values as one more `kinder`; false when a required field is empty. */
      add: (): boolean => {
        if (!kinder.validate()) return false;
        const rows = kinder.summary().filter(r => r.value !== '—');
        const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
        // the snapshot is taken HERE, never inside the updater: React may run the updater in the
        // next render, after reset() below emptied the editor — and payload() reads the latest
        // values (EF-38), so every entry arrived without its dates (EF-41, Doodle KB 5)
        const values = kinder.payload();
        const labels = { ...kinder.labels };
        setKinderEntries(list => [...list, { id, values, labels, rows }]);
        kinder.reset();
        return true;
      },
      remove: (id: string) => setKinderEntries(list => list.filter(e => e.id !== id)),
      /** Takes an entry back into the editor to change it. */
      edit: (id: string) => {
        const e = kinderEntries.find(x => x.id === id);
        if (!e) return;
        setKinderEntries(list => list.filter(x => x.id !== id));
        kinder.reset(e.values, e.labels);
      },
    },
  };
  const plan: PlanStep[] = [
    {
      key: 'anmeldungen', entity: 'anmeldungen', form: anmeldungen, label: nounOne('anmeldungen', entityLabel('anmeldungen')), primary: true,    },
    ...kinderEntries.map((entry, i) => ({
      key: `kinder:${entry.id}`, entity: 'kinder', label: `${nounOne('kinder', entityLabel('kinder'))} ${i + 1}`,
      needs: ['anmeldungen'],
      link: { anmeldung: 'anmeldungen' },
      values: (): FormValues => ({
        ...entry.values,
      }),
      // the review lists every entry („1. Termin: …“); „Ändern“ leads back to the list's step
      review: () => entry.rows.map(r => ({ ...r, key: `kinder:${entry.id}:${r.key}`, label: `${i + 1}. ${r.label}`, step: steps[r.key] })),
    } as PlanStep)),
  ];

  const submit = useJourneySubmit(servicePort, plan, { draftKey: 'kinder-anmelden', ...(options.check ? { check: options.check } : {}), onSuccess: (r) => {
    // EF-51: a created or changed parent record keeps its pair of doors in step (made, closed, reopened)
    for (const [k, rec] of Object.entries(r.records)) {
      const ent = plan.find(s => s.key === k)?.entity;
      if (ent && Object.values(DOOR_PARENTS).some(d => d.entity === ent)) void syncDoorsAfterWrite(ent, rec.id, rec.fields);
    }
  } });

  // A typed field the plan prefills from the picked record (`user:from_pick`),
  // still the person's to change: filled once, only while empty (PV-12)
  const prefillFrom = (pickKey: string, rec: JourneyRecord) => {
    void pickKey; void rec;
  };

  // Opened with `?<field>=<value>` for a field this flow asks — a dashboard
  // link that pre-picks the event, a form that hands the question on (J-2):
  // a typed field takes the value while it is empty (a draft wins), a pick
  // loads the record, takes it into the pick and selects it WITH its name.
  // `initial` with a bare record id gets its name the same way.
  const [linkedParams] = useState(() => new URLSearchParams(window.location.hash.split('?')[1] ?? ''));
  useEffect(() => {
    let on = true;
    const coerce = (form: StepForm, key: string, raw: string): unknown => {
      const kind = form.rules[key]?.kind;
      if (kind === 'number') { const n = Number(raw); return Number.isFinite(n) ? n : raw; }
      if (kind === 'bool') return raw === 'true' || raw === '1' || raw === 'ja';
      return raw;
    };
    { const v = linkedParams.get('vorname'); if (v !== null && isEmptyValue(anmeldungen.get('vorname'))) (anmeldungen.set as (k: string, v: unknown) => void)('vorname', coerce(anmeldungen, 'vorname', v)); }
    { const v = linkedParams.get('nachname'); if (v !== null && isEmptyValue(anmeldungen.get('nachname'))) (anmeldungen.set as (k: string, v: unknown) => void)('nachname', coerce(anmeldungen, 'nachname', v)); }
    { const v = linkedParams.get('strasse'); if (v !== null && isEmptyValue(anmeldungen.get('strasse'))) (anmeldungen.set as (k: string, v: unknown) => void)('strasse', coerce(anmeldungen, 'strasse', v)); }
    { const v = linkedParams.get('hausnummer'); if (v !== null && isEmptyValue(anmeldungen.get('hausnummer'))) (anmeldungen.set as (k: string, v: unknown) => void)('hausnummer', coerce(anmeldungen, 'hausnummer', v)); }
    { const v = linkedParams.get('postleitzahl'); if (v !== null && isEmptyValue(anmeldungen.get('postleitzahl'))) (anmeldungen.set as (k: string, v: unknown) => void)('postleitzahl', coerce(anmeldungen, 'postleitzahl', v)); }
    { const v = linkedParams.get('ort'); if (v !== null && isEmptyValue(anmeldungen.get('ort'))) (anmeldungen.set as (k: string, v: unknown) => void)('ort', coerce(anmeldungen, 'ort', v)); }
    { const v = linkedParams.get('telefon'); if (v !== null && isEmptyValue(anmeldungen.get('telefon'))) (anmeldungen.set as (k: string, v: unknown) => void)('telefon', coerce(anmeldungen, 'telefon', v)); }
    { const v = linkedParams.get('email'); if (v !== null && isEmptyValue(anmeldungen.get('email'))) (anmeldungen.set as (k: string, v: unknown) => void)('email', coerce(anmeldungen, 'email', v)); }
    { const v = linkedParams.get('verbindlich_bestaetigt'); if (v !== null && isEmptyValue(anmeldungen.get('verbindlich_bestaetigt'))) (anmeldungen.set as (k: string, v: unknown) => void)('verbindlich_bestaetigt', coerce(anmeldungen, 'verbindlich_bestaetigt', v)); }
    {
      const cur = forms.kinder.get('wunschgruppe');
      const fromLink = linkedParams.get('wunschgruppe');
      const unnamed = typeof cur === 'string' && cur !== '' && !forms.kinder.labels[cur] ? cur : null;
      const id = fromLink && isEmptyValue(cur) ? fromLink : unnamed;
      if (id) void servicePort.get('zeltgruppen', id).then(rec => {
        if (!on || !rec) return;
        picks.wunschgruppe.adopt(rec);
        const name = picks.wunschgruppe.labelOf(rec.id) ?? rec.id;
        (forms.kinder.set as (k: string, v: unknown, l?: string) => void)('wunschgruppe', rec.id, name);
        prefillFrom('wunschgruppe', rec);
      }).catch(() => undefined);
    }
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per link
  }, []);

  /** Props for a single-record pick step: {...flow.picks.x.select} {...flow.pick('x')} */
  const pick = (field: KinderAnmeldenFieldKey) => {
    const owner = allForms.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined; recordOf?(id: string): JourneyRecord | undefined }>)[field];
    return {
      selectedId: (typeof owner.get(field) === 'string' ? (owner.get(field) as string) : null) || null,
      // `field as never` collapsed the conditional SetArgs<E, never> to never and
      // no argument was assignable any more (tsc, live 23.09.2026); widen `set`
      // itself instead — the label stays a required third argument.
      onSelect: (id: string) => {
        (owner.set as (k: string, v: unknown, l?: string) => void)(field, id, search?.labelOf(id));
        const rec = search?.recordOf?.(id);
        if (rec) prefillFrom(field, rec);
      },
    };
  };
  /** Props for a multi-record pick step: {...flow.picks.x.select} {...flow.pickMany('x')} */
  const pickMany = (field: KinderAnmeldenFieldKey) => {
    const owner = allForms.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined }>)[field];
    return owner.records(field, id => search?.labelOf(id));
  };
  /** Validate every field the wizard asks in step `n` — for StepNav.onNext. */
  const validateStep = (n: number): boolean =>
    formList.every(f => f.validate(f.keys.filter(k => steps[k] === n)))    // the list's step: a filled editor is taken as one more entry; at least one entry is needed
    && (steps['kind_vorname'] !== n || (hasValues(kinder) ? lists.kinder.add() : kinderEntries.length > 0 || kinder.validate()));
  const reset = () => { submit.reset(); formList.forEach(f => f.reset()); kinder.reset(); setKinderEntries([]); };

  return {
    slug: 'kinder-anmelden' as const,
    draftKey: 'kinder-anmelden' as const,    entity: 'anmeldungen' as const,
    form: anmeldungen,
    forms, formList, picks, submit, steps, lists,    reviewStep: KINDERANMELDEN_REVIEW_STEP,
    pick, pickMany, validateStep, reset,    // the door the hook reads through — for what it does not own: availability
    // (useOccupancy(flow.port, …)), a count (useRecordCount(flow.port, …)). A page
    // importing servicePort next to the hook fails gate 3 (fewo 05.10.2026: the
    // gate taught useOccupancy(servicePort, …) and forbade servicePort at once)
    // READ ONLY (list, count, get): the hook's submit plan is the one way this flow
    // writes — `flow.port.create` / `.update` do not exist, in the type or at runtime.
    port: flowReadPort,
  };
}

export type KinderAnmeldenFlow = ReturnType<typeof useKinderAnmeldenFlow>;
