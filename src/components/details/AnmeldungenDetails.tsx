import type { Anmeldungen, Kinder } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface AnmeldungenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Anmeldungen;
  /** 1:N „Kinder" (anmeldung): VOLLE Liste — der Block filtert auf diesen Record. */
  kinderList: Kinder[];
  /** Zeilen-Klick → overlay.push auf das Kinder-Detail (nie der Edit-Dialog). */
  onOpenKinder: (record: Kinder) => void;
  /** Kontextuelles „+": öffnet den Kinder-Dialog mit diesem Record vorgesetzt. */
  onAddKinder?: () => void;
}

export function AnmeldungenDetails({
  record,
  kinderList,
  onOpenKinder,
  onAddKinder,
}: AnmeldungenDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('anmeldungen', 'vorname')} value={record.fields.vorname} format="text" />
        <RecordField label={fieldLabel('anmeldungen', 'nachname')} value={record.fields.nachname} format="text" />
        <RecordField label={fieldLabel('anmeldungen', 'strasse')} value={record.fields.strasse} format="text" />
        <RecordField label={fieldLabel('anmeldungen', 'hausnummer')} value={record.fields.hausnummer} format="text" />
        <RecordField label={fieldLabel('anmeldungen', 'postleitzahl')} value={record.fields.postleitzahl} format="text" />
        <RecordField label={fieldLabel('anmeldungen', 'ort')} value={record.fields.ort} format="text" />
        <RecordField label={fieldLabel('anmeldungen', 'telefon')} value={record.fields.telefon} format="text" />
        <RecordField label={fieldLabel('anmeldungen', 'email')} value={record.fields.email} format="email" />
        <RecordField label={fieldLabel('anmeldungen', 'verbindlich_bestaetigt')} value={record.fields.verbindlich_bestaetigt} format="bool" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('kinder')}
        items={kinderList.filter(r => extractRecordId(r.fields.anmeldung) === record.record_id)}
        map={r => ({ name: displayNameOf('kinder', r.fields as Record<string, unknown>) || appLabel('kinder'), meta: displayPart(r.fields.geburtsdatum) })}
        onOpen={onOpenKinder}
        onAdd={onAddKinder}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.ANMELDUNGEN} recordId={record.record_id} readOnly={!perms.canWrite('anmeldungen')} />
    </>
  );
}
