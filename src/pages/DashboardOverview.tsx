import { useMemo, useState } from 'react';
import { IconAlertCircle, IconMoodKid, IconPhone, IconPlus, IconSwimming, IconUsers } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import type { EnrichedKinder } from '@/types/enriched';
import { formatDate } from '@/lib/formatters';
import { tx, appLabel } from '@/i18n';
import { useClock, gruss, namen } from '@/lib/polish';
import { countOf } from '@/config/plan';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { Button } from '@/components/ui/button';
import { ChartWidget, type ChartRow, type ChartSegment } from '@/components/widgets/ChartWidget';
import { ZeltlagerAnmeldungQr } from '@/components/widgets/JoinQr';

type KindFilter = 'all' | 'allergie' | 'nichtschwimmer';

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { anmeldungen, kinder } = data;
  const crud = useEntityCrud(data);
  const enrichedKinder = crud.enriched.kinder;
  const clock = useClock();
  const [filter, setFilter] = useState<KindFilter>('all');
  const [sel, setSel] = useState<ChartSegment<EnrichedKinder> | null>(null);

  const hasAllergie = (k: EnrichedKinder) => !!k.fields.allergien_medikamente?.trim();
  const mitAllergie = useMemo(() => enrichedKinder.filter(hasAllergie), [enrichedKinder]);
  const nichtSchwimmer = useMemo(() => enrichedKinder.filter(k => k.fields.schwimmer !== true), [enrichedKinder]);

  const rows = useMemo<ChartRow<EnrichedKinder>[]>(
    () => enrichedKinder.map(k => ({ id: `kinder:${k.record_id}`, data: k })),
    [enrichedKinder],
  );

  const visible = useMemo(() => {
    const list = enrichedKinder
      .filter(k => filter === 'all' || (filter === 'allergie' ? hasAllergie(k) : k.fields.schwimmer !== true))
      .filter(k => !sel || sel.test({ id: `kinder:${k.record_id}`, data: k }));
    return [...list].sort((a, b) =>
      `${a.fields.kind_nachname ?? ''} ${a.fields.kind_vorname ?? ''}`.localeCompare(`${b.fields.kind_nachname ?? ''} ${b.fields.kind_vorname ?? ''}`));
  }, [enrichedKinder, filter, sel]);

  const toggle = (f: KindFilter) => setFilter(cur => (cur === f ? 'all' : f));
  const fullName = (k: EnrichedKinder) => `${k.fields.kind_vorname ?? ''} ${k.fields.kind_nachname ?? ''}`.trim();

  let context: string;
  if (kinder.length === 0) {
    context = tx('Noch keine Anmeldung eingegangen — teile den Link zur Anmeldeseite mit den Eltern.');
  } else if (mitAllergie.length > 0) {
    const n = namen(mitAllergie.map(k => k.fields.kind_vorname ?? ''));
    context = tx`Bei ${n} sind Allergien oder Medikamente hinterlegt.`;
  } else {
    const n = namen(enrichedKinder.map(k => k.fields.kind_vorname ?? ''));
    context = tx`Angemeldet sind ${n} — keine Allergien gemeldet.`;
  }

  const primary = (
    <div className="rounded-[27px] bg-card shadow-lg overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-6 pt-5">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          {appLabel('kinder')}
          {sel ? ` — ${sel.label}` : ''}
        </h2>
        <span className="text-xs text-muted-foreground">{countOf('kinder', visible.length, appLabel('kinder'))}</span>
      </div>
      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
          <IconMoodKid size={48} className="text-muted-foreground" />
          <p className="text-sm text-muted-foreground">{tx('Keine Kinder für diese Auswahl.')}</p>
          {crud.kinder.canWrite && (
            <Button onClick={() => crud.kinder.openCreate({})}>
              <IconPlus size={16} className="shrink-0" /> {tx('Kind erfassen')}
            </Button>
          )}
        </div>
      ) : (
        <ul className="divide-y divide-border px-2 py-2">
          {visible.map(k => (
            <li key={k.record_id}>
              <button
                type="button"
                onClick={() => crud.kinder.openDetail(k)}
                className="flex w-full min-w-0 flex-col gap-1 rounded-xl px-4 py-3 text-left hover:bg-muted"
              >
                <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="truncate font-medium text-foreground">{fullName(k)}</span>
                  <span className="text-xs text-muted-foreground">
                    {k.wunschgruppeName || tx('Ohne Wunschgruppe')}
                    {k.fields.geburtsdatum ? ` · ${formatDate(k.fields.geburtsdatum)}` : ''}
                    {k.fields.tshirt_groesse ? ` · ${k.fields.tshirt_groesse.label}` : ''}
                  </span>
                  {k.fields.schwimmer !== true && (
                    <span className="text-xs font-medium text-amber-600">{tx('Nichtschwimmer')}</span>
                  )}
                </div>
                {hasAllergie(k) && (
                  <div className="flex min-w-0 items-start gap-1.5 text-sm text-destructive">
                    <IconAlertCircle size={16} className="mt-0.5 shrink-0" />
                    <span className="line-clamp-2">{k.fields.allergien_medikamente}</span>
                  </div>
                )}
                <div className="flex min-w-0 items-center gap-1.5 text-sm text-foreground">
                  <IconPhone size={16} className="shrink-0 text-muted-foreground" />
                  <span className="truncate">
                    {tx('Notfall')}: {[k.fields.notfall_vorname, k.fields.notfall_nachname].filter(Boolean).join(' ') || '—'}
                    {k.fields.notfall_beziehung ? ` (${k.fields.notfall_beziehung})` : ''}
                    {k.fields.notfall_telefon ? ` · ${k.fields.notfall_telefon}` : ''}
                  </span>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-foreground">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground">{context}</p>
        </div>
        <Button asChild>
          <a href="#/intents/kinder-anmelden">
            <IconPlus size={16} className="shrink-0" /> {tx('Kinder anmelden')}
          </a>
        </Button>
      </div>

      <DashboardGrid
        variant="split"
        kpis={
          <StatStrip>
            <StatStripItem
              title={appLabel('anmeldungen')}
              value={anmeldungen.length}
              icon={<IconUsers size={18} className="text-muted-foreground" />}
            />
            <StatStripItem
              title={tx('Angemeldete Kinder')}
              value={kinder.length}
              icon={<IconMoodKid size={18} className="text-muted-foreground" />}
            />
            <StatStripItem
              title={tx('Allergien / Medikamente')}
              value={mitAllergie.length}
              tone={mitAllergie.length > 0 ? 'warning' : 'default'}
              icon={<IconAlertCircle size={18} className="text-muted-foreground" />}
              onClick={() => toggle('allergie')}
              active={filter === 'allergie'}
            />
            <StatStripItem
              title={tx('Nichtschwimmer')}
              value={nichtSchwimmer.length}
              icon={<IconSwimming size={18} className="text-muted-foreground" />}
              onClick={() => toggle('nichtschwimmer')}
              active={filter === 'nichtschwimmer'}
            />
          </StatStrip>
        }
        primary={primary}
        aside={
          <>
            <ChartWidget<EnrichedKinder>
              title={tx('Kinder je Wunschgruppe')}
              rows={rows}
              dimension={{ kind: 'category', accessor: r => r.data.wunschgruppeName || null, label: tx('Wunschgruppe') }}
              interaction={{ mode: 'filter', selectedKey: sel?.key ?? null, onSelect: setSel }}
            />
            <ChartWidget<EnrichedKinder>
              title={tx('T-Shirts zum Bestellen')}
              rows={rows}
              dimension={{ kind: 'category', accessor: r => r.data.fields.tshirt_groesse, label: tx('Größe') }}
            />
            <div className="rounded-[27px] bg-card p-6 shadow-lg overflow-hidden">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                {tx('Link zur Anmeldung')}
              </h2>
              <ZeltlagerAnmeldungQr size={160} title={tx('QR-Code zur Anmeldung')} />
            </div>
          </>
        }
      />
      {crud.surfaces}
    </div>
  );
}
