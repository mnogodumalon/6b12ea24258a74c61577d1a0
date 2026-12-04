import type { Kinder, Anmeldungen, Zeltgruppen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface KinderDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Kinder;
  /** N:1-Ziel „Anmeldungen": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  anmeldungenList: Anmeldungen[];
  /** Klick auf die Anmeldungen-Relation → overlay.push auf dessen Detail. */
  onOpenAnmeldungen?: (record: Anmeldungen) => void;
  /** N:1-Ziel „Zeltgruppen": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  zeltgruppenList: Zeltgruppen[];
  /** Klick auf die Zeltgruppen-Relation → overlay.push auf dessen Detail. */
  onOpenZeltgruppen?: (record: Zeltgruppen) => void;
}

export function KinderDetails({
  record,
  anmeldungenList,
  onOpenAnmeldungen,
  zeltgruppenList,
  onOpenZeltgruppen,
}: KinderDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const anmeldungTarget = anmeldungenList.find(r => r.record_id === extractRecordId(record.fields.anmeldung));
  const wunschgruppeTarget = zeltgruppenList.find(r => r.record_id === extractRecordId(record.fields.wunschgruppe));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('kinder', 'kind_vorname')} value={record.fields.kind_vorname} format="text" />
        <RecordField label={fieldLabel('kinder', 'kind_nachname')} value={record.fields.kind_nachname} format="text" />
        <RecordField label={fieldLabel('kinder', 'geburtsdatum')} value={record.fields.geburtsdatum} format="date" />
        <RecordField label={fieldLabel('kinder', 'tshirt_groesse')} value={record.fields.tshirt_groesse} format="pill" />
        <RecordField label={fieldLabel('kinder', 'schwimmer')} value={record.fields.schwimmer} format="bool" />
        <RecordField label={fieldLabel('kinder', 'allergien_medikamente')} value={record.fields.allergien_medikamente} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('kinder', 'notfall_vorname')} value={record.fields.notfall_vorname} format="text" />
        <RecordField label={fieldLabel('kinder', 'notfall_nachname')} value={record.fields.notfall_nachname} format="text" />
        <RecordField label={fieldLabel('kinder', 'notfall_telefon')} value={record.fields.notfall_telefon} format="text" />
        <RecordField label={fieldLabel('kinder', 'notfall_beziehung')} value={record.fields.notfall_beziehung} format="text" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={2}>
        <RecordRelation
          label={fieldLabel('kinder', 'anmeldung')}
          name={anmeldungTarget ? (displayNameOf('anmeldungen', anmeldungTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[anmeldungTarget?.fields.telefon, anmeldungTarget?.fields.email].filter(Boolean).join(' · ') || undefined}
          onClick={anmeldungTarget && onOpenAnmeldungen ? () => onOpenAnmeldungen!(anmeldungTarget!) : undefined}
        />
        <RecordRelation
          label={fieldLabel('kinder', 'wunschgruppe')}
          name={wunschgruppeTarget ? (displayNameOf('zeltgruppen', wunschgruppeTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={undefined}
          onClick={wunschgruppeTarget && onOpenZeltgruppen ? () => onOpenZeltgruppen!(wunschgruppeTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.KINDER} recordId={record.record_id} readOnly={!perms.canWrite('kinder')} />
    </>
  );
}
