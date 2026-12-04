/**
 * Kinder anmelden — 3-Schritt-Wizard.
 * Steps: 1) Angaben der Erziehungsberechtigten → 2) Kinder samt Wunschgruppe und Notfallkontakt erfassen → 3) Prüfen, verbindlich bestätigen & absenden.
 * Reads: zeltgruppen. Writes: anmeldungen (einmal), kinder (je Kind ein Eintrag) via useKinderAnmeldenFlow.
 * Composes: IntentWizardShell, Bound, Field, ListEntries, EntitySelectStep, StepNav, SummaryStep, SuccessStep.
 */
import { useRef, useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { Bound } from '@/components/blocks/Bound';
import { Field } from '@/components/blocks/Field';
import { ListEntries } from '@/components/blocks/ListEntries';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText } from '@/lib/journey';
import { useKinderAnmeldenFlow } from '@/lib/journey/flows/KinderAnmelden';
import type { KinderAnmeldenForms } from '@/lib/journey/flows/KinderAnmelden';
import { tx } from '@/i18n';

export default function KinderAnmeldenPage() {
  const [step, setStep] = useState(1);
  const formsRef = useRef<KinderAnmeldenForms | null>(null);

  const flow = useKinderAnmeldenFlow({
    steps: {
      vorname: 1, nachname: 1, strasse: 1, hausnummer: 1, postleitzahl: 1, ort: 1, telefon: 1, email: 1,
      kind_vorname: 2, kind_nachname: 2, geburtsdatum: 2, tshirt_groesse: 2, schwimmer: 2,
      allergien_medikamente: 2, wunschgruppe: 2,
      notfall_vorname: 2, notfall_nachname: 2, notfall_telefon: 2, notfall_beziehung: 2,
    },
    items: {
      wunschgruppe: r => ({ id: r.id, title: fieldText(r, 'gruppenname'), subtitle: fieldText(r, 'beschreibung') || undefined }),
    },
    check: () => {
      const forms = formsRef.current;
      if (forms && forms.anmeldungen.missing.length > 0) {
        return tx('Ein Kind kann nur zusammen mit den Angaben der Erziehungsberechtigten angemeldet werden.');
      }
      return null;
    },
  });
  formsRef.current = flow.forms;

  const reviewStep = 3;

  return (
    <IntentWizardShell
      title={tx('Kinder anmelden')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Deine Angaben und die deiner Kinder samt Notfallkontakt in einem Durchgang.'),
        needs: [
          tx('Name, Anschrift, Telefon und E-Mail von dir'),
          tx('Geburtsdatum und T-Shirt-Größe jedes Kindes'),
          tx('Einen Notfallkontakt pro Kind'),
        ],
      }}
    >
      <WizardStep label={tx('Eltern')} heading={tx('Deine Angaben')} description={tx('Wer meldet an? Trage deinen Namen, deine Anschrift und deine Kontaktdaten ein.')}>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Bound form={flow.forms.anmeldungen} name="vorname" />
            <Bound form={flow.forms.anmeldungen} name="nachname" />
          </div>
          <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
            <Bound form={flow.forms.anmeldungen} name="strasse" />
            <Bound form={flow.forms.anmeldungen} name="hausnummer" />
          </div>
          <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
            <Bound form={flow.forms.anmeldungen} name="postleitzahl" />
            <Bound form={flow.forms.anmeldungen} name="ort" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Bound form={flow.forms.anmeldungen} name="telefon" />
            <Bound form={flow.forms.anmeldungen} name="email" />
          </div>
          <StepNav hideBack onNext={() => flow.validateStep(1)} nextStepLabel={tx('Kinder')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Kinder')} heading={tx('Deine Kinder')} description={tx('Erfasse jedes Kind mit Wunschgruppe und Notfallkontakt und füge es hinzu.')}>
        <div className="space-y-4">
          <ListEntries list={flow.lists.kinder} addLabel={tx('Kind hinzufügen')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Bound form={flow.forms.kinder} name="kind_vorname" />
              <Bound form={flow.forms.kinder} name="kind_nachname" />
            </div>
            <Bound form={flow.forms.kinder} name="geburtsdatum" />
            <Bound form={flow.forms.kinder} name="tshirt_groesse" />
            <Bound form={flow.forms.kinder} name="schwimmer" />
            <Bound form={flow.forms.kinder} name="allergien_medikamente" rows={3} />
            <Field form={flow.forms.kinder} name="wunschgruppe">
              <EntitySelectStep
                {...flow.picks.wunschgruppe.select}
                {...flow.pick('wunschgruppe')}
                columns={1}
                searchPlaceholder={tx('Gruppe suchen …')}
              />
            </Field>
            <div className="space-y-4 rounded-xl border border-border bg-muted/40 p-4">
              <p className="text-sm font-medium text-foreground">{tx('Notfallkontakt für dieses Kind')}</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Bound form={flow.forms.kinder} name="notfall_vorname" />
                <Bound form={flow.forms.kinder} name="notfall_nachname" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Bound form={flow.forms.kinder} name="notfall_telefon" />
                <Bound form={flow.forms.kinder} name="notfall_beziehung" hint={tx('z. B. Oma, Onkel, Nachbarin')} />
              </div>
            </div>
          </ListEntries>
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => flow.validateStep(2)}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')} heading={tx('Prüfen und anmelden')} description={tx('Schau alles noch einmal an und bestätige verbindlich.')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            confirmLabel={tx('Verbindlich anmelden')}
            whatHappensNext={tx('Wir legen deine Anmeldung und alle Kinder in einem Durchgang an.')}
          >
            <Bound form={flow.forms.anmeldungen} name="verbindlich_bestaetigt" />
          </SummaryStep>
        )}
        {!flow.submit.done && (
          <StepNav hideBack={false} onBack={() => setStep(2)} nextDisabled nextLabel={tx('Oben bestätigen')} />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          title={tx('Anmeldung eingegangen')}
          whatHappensNext={tx('Wir melden uns bei dir, sobald die Gruppen feststehen.')}
          next={[{ label: tx('Zum Dashboard'), href: '#/' }]}
        />
      )}
    </IntentWizardShell>
  );
}
