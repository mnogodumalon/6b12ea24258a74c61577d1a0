/**
 * EntityCrud — pre-generated CRUD + overlay plumbing for the dashboard.
 * Compose it; NEVER re-roll dialog state, submit handlers, an overlay stack
 * or a RecordOverlayHost in the page — this file owns all of it.
 *
 * API at a glance:
 *   const data = useDashboardData();
 *   const crud = useEntityCrud(data, {
 *     // optional — the ONE semantic slot on the overlay: the record's next
 *     // workflow step. Return undefined for types without one.
 *     footer: (top) => top.type === 'zeltgruppen'
 *       ? { label: …, onClick: () => … }
 *       : undefined,
 *   });
 *
 *   `top.type` is the SAME camelCase key as `crud.<entity>` — one spelling
 *   per entity, everywhere in this API.
 *   …
 *   crud.zeltgruppen.openCreate({ …defaults })   // create dialog, prefilled — defaults are
 *                                       // shape-tolerant: bare lookup keys / record ids are fine
 *   crud.zeltgruppen.openEdit(record)            // edit dialog (recordId + defaults wired)
 *   crud.zeltgruppen.openDetail(record)          // record overlay — pass the RAW record,
 *                                       // enrichment is resolved inside
 *   crud.overlay                         // RecordOverlayStack<OverlayItem> for drills:
 *                                       // push / pop / replace / close
 *   crud.enriched.zeltgruppen              // the display-ready array for EVERY entity —
 *                                       // Enriched* where relations exist, the raw array
 *                                       // otherwise. Reuse these; never call enrich*()
 *                                       // in the page, and never guess which entity has
 *                                       // one: they all do.
 *   {crud.surfaces}                      // render ONCE at the end of the page JSX:
 *                                       // all entity dialogs + the overlay host
 *
 * Built in (do NOT re-implement): optimistic update + Rückgängig counter-write
 * on edit, fetchAll-on-error, edit-from-overlay, and per-entity overlay bodies
 * (RecordHeader + <{Entity}Details> with every relation reachable and the
 * contextual "+" prefilled; list-field back-references additionally get a
 * "choose existing" picker that links an EXISTING record — built in, do not
 * re-roll). Drag writes (onEventDrop/onCardMove) stay YOURS:
 * optimistic setter first, PATCH in background, undoToast with counter-write.
 *
 * Overlay content per entity (the host renders these — you never compose
 * Details blocks yourself):
 *   zeltgruppen: gruppenname, beschreibung  ·  ← kinder (list + contextual +)
 *   anmeldungen: vorname, nachname, strasse, hausnummer, postleitzahl, ort, telefon, email, …  ·  ← kinder (list + contextual +)
 *   kinder: anmeldung, kind_vorname, kind_nachname, geburtsdatum, tshirt_groesse, schwimmer, allergien_medikamente, wunschgruppe, …  ·  → anmeldungen · → zeltgruppen
 */
import { useState, useMemo, type ReactNode } from 'react';
import type { Zeltgruppen, Anmeldungen, Kinder } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl } from '@/services/livingAppsService';
import { enrichKinder } from '@/lib/enrich';
import type { EnrichedKinder } from '@/types/enriched';
import { useDashboardData } from '@/hooks/useDashboardData';
import {
  useRecordOverlayStack, RecordOverlayHost, RecordHeader,
  type RecordOverlayStack,
} from '@/components/widgets/RecordView';
import { ZeltgruppenDialog, type ZeltgruppenDialogDefaults } from '@/components/dialogs/ZeltgruppenDialog';
import { ZeltgruppenDetails } from '@/components/details/ZeltgruppenDetails';
import { AnmeldungenDialog, type AnmeldungenDialogDefaults } from '@/components/dialogs/AnmeldungenDialog';
import { AnmeldungenDetails } from '@/components/details/AnmeldungenDetails';
import { KinderDialog, type KinderDialogDefaults } from '@/components/dialogs/KinderDialog';
import { KinderDetails } from '@/components/details/KinderDetails';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { t, appLabel } from '@/i18n';
import { undoToast } from '@/lib/polish';
import { usePermissions } from '@/lib/permissions';
import { toast } from 'sonner';
import { syncDoorsAfterWrite } from '@/lib/publicDoors';
import { displayNameOf, displayPart } from '@/lib/journey/rules';
import { formatDate } from '@/lib/formatters';

// The overlay union — one branch per entity, `record` typed the way the data
// flows: Enriched* where enrichment exists, the raw record type otherwise.
// The host resolves enrichment itself; pages pass raw records everywhere.
export type OverlayItem =
  | { type: 'zeltgruppen'; record: Zeltgruppen }
  | { type: 'anmeldungen'; record: Anmeldungen }
  | { type: 'kinder'; record: EnrichedKinder };

/** The useDashboardData() return — pass it in, never re-fetch inside. */
export type EntityCrudData = ReturnType<typeof useDashboardData>;

export interface EntityCrudOptions {
  /** Per-type overlay footer — the record's next workflow step. */
  /** The action may return a sentence — the reason the step was NOT taken; the overlay shows it under the button. */
  footer?: (top: OverlayItem) => ReactNode | { label: ReactNode; onClick: () => void | string | Promise<void | string> } | undefined;
  placement?: 'side' | 'center';
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export interface EntityCrudApi<TRecord, TDefaults> {
  /** Open the create dialog, optionally prefilled (shape-tolerant defaults). */
  openCreate: (defaults?: TDefaults) => void;
  /** Open the edit dialog for a record (recordId + defaults are wired). */
  openEdit: (record: TRecord) => void;
  /** Open the record overlay (raw record is fine — enrichment resolved inside). */
  openDetail: (record: TRecord) => void;
  /** May the signed-in user create/change records of this list? (the
   *  platform's rights — show a „+ Neu“ only when true; openCreate/openEdit
   *  refuse with a notice otherwise). */
  canWrite: boolean;
}

export interface EntityCrud {
  /** The overlay stack for drills: push / pop / replace / close. */
  overlay: RecordOverlayStack<OverlayItem>;
  /** Render ONCE at the end of the page JSX — all dialogs + the overlay host. */
  surfaces: ReactNode;
  zeltgruppen: EntityCrudApi<Zeltgruppen, ZeltgruppenDialogDefaults>;
  anmeldungen: EntityCrudApi<Anmeldungen, AnmeldungenDialogDefaults>;
  kinder: EntityCrudApi<Kinder, KinderDialogDefaults>;
  /** The display-ready array per entity: Enriched* where an enrich function
   *  exists, the raw array otherwise. One key per entity so no page has to
   *  know which is which. Reuse these; never re-enrich in the page. */
  enriched: { zeltgruppen: Zeltgruppen[]; anmeldungen: Anmeldungen[]; kinder: EnrichedKinder[] };
}

export function useEntityCrud(data: EntityCrudData, options?: EntityCrudOptions): EntityCrud {
  const overlay = useRecordOverlayStack<OverlayItem>();
  // the platform's rights of the signed-in user (lib/permissions.ts) — unknown = allowed
  const perms = usePermissions();
  const refuse = () => { toast.error(t('perm_denied_title'), { description: t('perm_denied_desc') }); };
  const [zeltgruppenDialog, setZeltgruppenDialog] = useState<{ defaults?: ZeltgruppenDialogDefaults; editing?: Zeltgruppen } | null>(null);
  const [anmeldungenDialog, setAnmeldungenDialog] = useState<{ defaults?: AnmeldungenDialogDefaults; editing?: Anmeldungen } | null>(null);
  const [kinderDialog, setKinderDialog] = useState<{ defaults?: KinderDialogDefaults; editing?: Kinder } | null>(null);
  const enrichedKinder = useMemo(() => enrichKinder(data.kinder, { anmeldungenMap: data.anmeldungenMap, zeltgruppenMap: data.zeltgruppenMap }), [data.kinder, data.anmeldungenMap, data.zeltgruppenMap]);

  function detailZeltgruppen(record: Zeltgruppen, push = false) {
    const item: OverlayItem = { type: 'zeltgruppen', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitZeltgruppen(fields: Zeltgruppen['fields']) {
    const editing = zeltgruppenDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setZeltgruppen(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateZeltgruppenEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('zeltgruppen')} — ${t('crud_updated')}`, async () => {
        data.setZeltgruppen(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateZeltgruppenEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('zeltgruppen', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createZeltgruppenEntry(fields);
      undoToast(`${appLabel('zeltgruppen')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('zeltgruppen', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailAnmeldungen(record: Anmeldungen, push = false) {
    const item: OverlayItem = { type: 'anmeldungen', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitAnmeldungen(fields: Anmeldungen['fields']) {
    const editing = anmeldungenDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setAnmeldungen(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateAnmeldungenEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('anmeldungen')} — ${t('crud_updated')}`, async () => {
        data.setAnmeldungen(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateAnmeldungenEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('anmeldungen', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createAnmeldungenEntry(fields);
      undoToast(`${appLabel('anmeldungen')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('anmeldungen', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailKinder(record: Kinder, push = false) {
    const rec = enrichedKinder.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'kinder', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitKinder(fields: Kinder['fields']) {
    const editing = kinderDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setKinder(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateKinderEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('kinder')} — ${t('crud_updated')}`, async () => {
        data.setKinder(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateKinderEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('kinder', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createKinderEntry(fields);
      undoToast(`${appLabel('kinder')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('kinder', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  const surfaces = (
    <>
      <ZeltgruppenDialog
        open={zeltgruppenDialog !== null}
        onClose={() => setZeltgruppenDialog(null)}
        onSubmit={submitZeltgruppen}
        defaultValues={zeltgruppenDialog?.defaults}
        recordId={zeltgruppenDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Zeltgruppen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Zeltgruppen']}
      />
      <AnmeldungenDialog
        open={anmeldungenDialog !== null}
        onClose={() => setAnmeldungenDialog(null)}
        onSubmit={submitAnmeldungen}
        defaultValues={anmeldungenDialog?.defaults}
        recordId={anmeldungenDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Anmeldungen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Anmeldungen']}
      />
      <KinderDialog
        open={kinderDialog !== null}
        onClose={() => setKinderDialog(null)}
        onSubmit={submitKinder}
        defaultValues={kinderDialog?.defaults}
        recordId={kinderDialog?.editing?.record_id}
        anmeldungenList={data.anmeldungen}
        zeltgruppenList={data.zeltgruppen}
        enablePhotoScan={AI_PHOTO_SCAN['Kinder']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Kinder']}
      />
      <RecordOverlayHost
        overlay={overlay}
        placement={options?.placement}
        size={options?.size}
        footer={options?.footer}
        render={(top) => {
          if (top.type === 'zeltgruppen') {
            return (
              <>
                <RecordHeader title={displayNameOf('zeltgruppen', top.record.fields as Record<string, unknown>) || appLabel('zeltgruppen')} subtitle={undefined} />
                <ZeltgruppenDetails
                  record={top.record}
                  kinderList={data.kinder}
                  onOpenKinder={(r) => detailKinder(r, true)}
                  onAddKinder={perms.canWrite('kinder') ? () => setKinderDialog({ defaults: { wunschgruppe: createRecordUrl(APP_IDS.ZELTGRUPPEN, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'anmeldungen') {
            return (
              <>
                <RecordHeader title={displayNameOf('anmeldungen', top.record.fields as Record<string, unknown>) || appLabel('anmeldungen')} subtitle={undefined} />
                <AnmeldungenDetails
                  record={top.record}
                  kinderList={data.kinder}
                  onOpenKinder={(r) => detailKinder(r, true)}
                  onAddKinder={perms.canWrite('kinder') ? () => setKinderDialog({ defaults: { anmeldung: createRecordUrl(APP_IDS.ANMELDUNGEN, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'kinder') {
            return (
              <>
                <RecordHeader title={displayNameOf('kinder', top.record.fields as Record<string, unknown>) || appLabel('kinder')} subtitle={top.record.fields.geburtsdatum ? formatDate(top.record.fields.geburtsdatum) : undefined} />
                <KinderDetails
                  record={top.record}
                  anmeldungenList={data.anmeldungen}
                  onOpenAnmeldungen={(r) => detailAnmeldungen(r, true)}
                  zeltgruppenList={data.zeltgruppen}
                  onOpenZeltgruppen={(r) => detailZeltgruppen(r, true)}
                />
              </>
            );
          }
          return null;
        }}
        canEdit={(top) => {
          if (top.type === 'zeltgruppen') return perms.canWrite('zeltgruppen');
          if (top.type === 'anmeldungen') return perms.canWrite('anmeldungen');
          if (top.type === 'kinder') return perms.canWrite('kinder');
          return true;
        }}
        onEdit={(top) => {
          overlay.close();
          if (top.type === 'zeltgruppen') setZeltgruppenDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'anmeldungen') setAnmeldungenDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'kinder') setKinderDialog({ editing: top.record, defaults: top.record.fields });
        }}
      />
    </>
  );

  return {
    overlay,
    surfaces,
    zeltgruppen: {
      openCreate: (defaults?: ZeltgruppenDialogDefaults) => (perms.canWrite('zeltgruppen') ? setZeltgruppenDialog({ defaults }) : refuse()),
      openEdit: (record: Zeltgruppen) => (perms.canWrite('zeltgruppen') ? setZeltgruppenDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Zeltgruppen) => detailZeltgruppen(record, false),
      canWrite: perms.canWrite('zeltgruppen'),
    },
    anmeldungen: {
      openCreate: (defaults?: AnmeldungenDialogDefaults) => (perms.canWrite('anmeldungen') ? setAnmeldungenDialog({ defaults }) : refuse()),
      openEdit: (record: Anmeldungen) => (perms.canWrite('anmeldungen') ? setAnmeldungenDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Anmeldungen) => detailAnmeldungen(record, false),
      canWrite: perms.canWrite('anmeldungen'),
    },
    kinder: {
      openCreate: (defaults?: KinderDialogDefaults) => (perms.canWrite('kinder') ? setKinderDialog({ defaults }) : refuse()),
      openEdit: (record: Kinder) => (perms.canWrite('kinder') ? setKinderDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Kinder) => detailKinder(record, false),
      canWrite: perms.canWrite('kinder'),
    },
    enriched: { zeltgruppen: data.zeltgruppen, anmeldungen: data.anmeldungen, kinder: enrichedKinder },
  };
}
