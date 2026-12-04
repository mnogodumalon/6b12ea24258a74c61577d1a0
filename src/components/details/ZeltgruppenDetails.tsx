import type { Zeltgruppen, Kinder } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface ZeltgruppenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Zeltgruppen;
  /** 1:N „Kinder" (wunschgruppe): VOLLE Liste — der Block filtert auf diesen Record. */
  kinderList: Kinder[];
  /** Zeilen-Klick → overlay.push auf das Kinder-Detail (nie der Edit-Dialog). */
  onOpenKinder: (record: Kinder) => void;
  /** Kontextuelles „+": öffnet den Kinder-Dialog mit diesem Record vorgesetzt. */
  onAddKinder?: () => void;
}

export function ZeltgruppenDetails({
  record,
  kinderList,
  onOpenKinder,
  onAddKinder,
}: ZeltgruppenDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('zeltgruppen', 'gruppenname')} value={record.fields.gruppenname} format="text" />
        <RecordField label={fieldLabel('zeltgruppen', 'beschreibung')} value={record.fields.beschreibung} format="longtext" className="md:col-span-2" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('kinder')}
        items={kinderList.filter(r => extractRecordId(r.fields.wunschgruppe) === record.record_id)}
        map={r => ({ name: displayNameOf('kinder', r.fields as Record<string, unknown>) || appLabel('kinder'), meta: displayPart(r.fields.geburtsdatum) })}
        onOpen={onOpenKinder}
        onAdd={onAddKinder}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.ZELTGRUPPEN} recordId={record.record_id} readOnly={!perms.canWrite('zeltgruppen')} />
    </>
  );
}
