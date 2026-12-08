import React, { useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { AdditivesAndInsulinCard } from './components/electrolytes/AdditivesAndInsulinCard';
import { SaltBalancerPanel } from './components/electrolytes/SaltBalancerPanel';
import { CyclicRampPanel } from './components/cycling/CyclicRampPanel';
import { InstitutionalFormularyModal } from './components/formulary/InstitutionalFormularyModal';
import { ClinicalDisclaimerBanner } from './components/layout/ClinicalDisclaimerBanner';
import { Header } from './components/layout/Header';
import { EhrOrderPreview } from './components/output/EhrOrderPreview';
import { NoteTemplateStudioModal } from './components/output/NoteTemplateStudioModal';
import { ProgressNoteBuilder } from './components/output/ProgressNoteBuilder';
import { StickySummaryCard } from './components/output/StickySummaryCard';
import { PatientAssessmentCard } from './components/patient/PatientAssessmentCard';
import { RegimenBuilderCard } from './components/regimen/RegimenBuilderCard';
import { LiveGuardrailRail } from './components/safety/LiveGuardrailRail';
import { useFormularyProfile } from './hooks/useFormularyProfile';
import {
  DEFAULT_FORMULARY_PROFILE,
  useLocalStoragePreferences,
} from './hooks/useLocalStoragePreferences';
import { useNoteStudio } from './hooks/useNoteStudio';
import { usePnCalculation, type InsulinTitrationOptions } from './hooks/usePnCalculation';
import { useTheme } from './hooks/useTheme';
import {
  generatePnProgressNote,
  resolveActiveNoteProfile,
  type NoteProfileId,
} from './note-blocks';
import type { PatientClinicalContext, PnRegimenOrder } from './types/pn';
import type { InstitutionalFormularyProfile } from './types/preferences';

function createInitialPatientContext(): PatientClinicalContext {
  return {
    cohort: 'adult_stable',
    ageYears: 58,
    sex: 'male',
    actualWeightKg: 70,
    dosingWeightBasis: 'actual',
    effectiveDosingWeightKg: 70,
    heightCm: 175,
    route: 'central',
    allergies: [],
    labs: {
      sodiumMeqPerL: 139,
      potassiumMeqPerL: 4.1,
      chlorideMeqPerL: 103,
      bicarbonateMeqPerL: 24,
      calciumMgPerDl: 9.1,
      phosphorusMgPerDl: 3.4,
      magnesiumMgPerDl: 2.0,
      glucoseMgPerDl: 132,
      triglyceridesMgPerDl: 145,
      totalBilirubinMgPerDl: 0.8,
      directBilirubinMgPerDl: 0.2,
      alkalinePhosphataseUPerL: 85,
      albuminGPerDl: 3.6,
    },
    concomitantInfusions: {
      propofol1PctRateMlHr: 0,
      propofolHoursPerDay: 24,
      clevidipineRateMlHr: 0,
      clevidipineHoursPerDay: 24,
      dextrose5PctCarrierMlDay: 0,
    },
    isSevereRefeedingRisk: false,
    isDiabetesOrHighRiskInsulin: false,
    isOnHighDoseSteroids: false,
    isUnmonitoredOrFloorLine: false,
  };
}

function createInitialRegimen(
  aaStockId: string,
  dextroseStockId: string,
  mviId: string,
  traceId: string,
): PnRegimenOrder {
  return {
    modality: 'custom_2in1',
    mcbProductId: 'clinimix-e-5-15',
    mcbSizingMethod: 'protein',
    mcbTargetValue: 90,
    ileProductId: 'smoflipid-20',
    ileSeparateInfusionHours: 12,
    ileDaysPerWeek: 7,
    aaStockId,
    dextroseStockId,
    macros: {
      aminoAcidsGrams: 90,
      dextroseHydrousGrams: 250,
      lipidGrams: 50,
      totalVolumeMl: 2000,
    },
    electrolytes: {
      sodiumMeq: 80,
      potassiumMeq: 60,
      calciumMeq: 10,
      magnesiumMeq: 12,
      phosphorusMmol: 30,
      chlorideToAcetateRatioPct: 50,
      preferSodiumPhosphate: false,
    },
    additives: {
      multivitaminId: mviId,
      multivitaminVolumeMl: 10,
      traceElementId: traceId,
      traceElementVolumeMl: 1,
      extraZincMg: 0,
      extraSeleniumMcg: 0,
      regularInsulinUnits: 0,
      famotidineMg: 0,
      thiamineMg: 0,
      folicAcidMg: 0,
      phytonadioneMg: 0,
      lCysteineHclMgPerGramAa: 0,
      levocarnitineMg: 0,
      heparinUnitsPerMlBag: 0,
      ironDextranIncluded: false,
      albuminIncluded: false,
      octreotideRequestedInBag: false,
    },
    cyclingProtocol: 'continuous_24h',
    infusionDurationHours: 24,
  };
}

export const App: React.FC = () => {
  const {
    preferences,
    setTheme,
    updateFormulary,
    replaceFormulary,
    shareImportStatus,
    dismissShareImportStatus,
  } = useLocalStoragePreferences();
  useTheme(preferences.theme, setTheme);
  const formulary = useFormularyProfile(preferences.activeFormulary);
  const [isFormularyModalOpen, setIsFormularyModalOpen] = useState(false);
  const [isNoteStudioOpen, setIsNoteStudioOpen] = useState(false);
  const [useSoapProfile, setUseSoapProfile] = useState(false);
  const [outputTab, setOutputTab] = useState<'ehr' | 'note'>('ehr');
  const { studio, saveStudio, resetStudio } = useNoteStudio();

  const [context, setContext] = useState<PatientClinicalContext>(() =>
    createInitialPatientContext(),
  );
  const [regimen, setRegimen] = useState<PnRegimenOrder>(() =>
    createInitialRegimen(
      formulary.defaultAdultAaStockId,
      formulary.defaultDextroseStockId,
      formulary.defaultAdultMviId,
      formulary.defaultTraceId,
    ),
  );
  const [mcb2PreferredContainerMl, setMcb2PreferredContainerMl] = useState<1000 | 2000>(2000);
  const [mcb2IleVolumeMlDay, setMcb2IleVolumeMlDay] = useState<number>(250);
  const [mcb3BagVolumeMl, setMcb3BagVolumeMl] = useState<number>(2053);
  const [mcb3InfusedVolumeMl, setMcb3InfusedVolumeMl] = useState<number | undefined>(undefined);
  const [insulinOptions, setInsulinOptions] = useState<InsulinTitrationOptions>({});

  const calc = usePnCalculation({
    context,
    regimen,
    ibwFormula: formulary.ibwFormula,
    potassiumPhosphateStockId: formulary.potassiumPhosphateStockId,
    noteTemplates: preferences.activeFormulary.noteTemplateStatements,
    mcb2PreferredContainerMl,
    mcb2IleVolumeMlDay,
    mcb3BagVolumeMl,
    mcb3InfusedVolumeMl,
    insulinOptions,
  });

  const autoProfileId: NoteProfileId = useMemo(
    () => resolveActiveNoteProfile(context),
    [context],
  );
  const activeProfileId: NoteProfileId = useSoapProfile ? 'soap_concise' : autoProfileId;

  const liveBlockNoteText = useMemo(
    () =>
      generatePnProgressNote(
        calc,
        preferences.activeFormulary.noteTemplateStatements,
        studio,
        activeProfileId,
      ),
    [calc, preferences.activeFormulary.noteTemplateStatements, studio, activeProfileId],
  );

  const handleResetAll = () => {
    setContext(createInitialPatientContext());
    setRegimen(
      createInitialRegimen(
        formulary.defaultAdultAaStockId,
        formulary.defaultDextroseStockId,
        formulary.defaultAdultMviId,
        formulary.defaultTraceId,
      ),
    );
    setMcb2PreferredContainerMl(2000);
    setMcb2IleVolumeMlDay(250);
    setMcb3BagVolumeMl(2053);
    setMcb3InfusedVolumeMl(undefined);
    setInsulinOptions({});
  };

  const syncRegimenToFormulary = (nextProfile: InstitutionalFormularyProfile) => {
    const enabledMcbs = new Set(nextProfile.enabledMcbIds);
    const enabledAdultIles = nextProfile.enabledIleIds.filter(
      (id) => id !== 'omegaven-10',
    );
    const enabledIleSet = new Set(enabledAdultIles);

    setRegimen((prev) => {
      const nextMcbId =
        prev.mcbProductId && enabledMcbs.has(prev.mcbProductId)
          ? prev.mcbProductId
          : (nextProfile.enabledMcbIds[0] ?? prev.mcbProductId);
      const nextIleId =
        prev.ileProductId && enabledIleSet.has(prev.ileProductId)
          ? prev.ileProductId
          : (enabledAdultIles[0] ?? prev.ileProductId);
      return {
        ...prev,
        mcbProductId: nextMcbId,
        ileProductId: nextIleId,
        aaStockId: nextProfile.defaultAdultAaStockId,
        dextroseStockId: nextProfile.defaultDextroseStockId,
        additives: {
          ...prev.additives,
          multivitaminId: nextProfile.defaultAdultMviId,
        },
      };
    });
  };

  const handleSaveFormulary = (nextProfile: InstitutionalFormularyProfile) => {
    replaceFormulary(nextProfile);
    syncRegimenToFormulary(nextProfile);
  };

  const handleResetFormulary = () => {
    replaceFormulary(DEFAULT_FORMULARY_PROFILE);
    syncRegimenToFormulary(DEFAULT_FORMULARY_PROFILE);
  };

  const handleJumpToOutputSuite = () => {
    if (typeof document === 'undefined') return;
    document.getElementById('output-suite')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-indigo-600 focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>
      <Header
        profileName={preferences.activeFormulary.profileName}
        themePreference={preferences.theme}
        onChangeTheme={setTheme}
        onResetAll={handleResetAll}
        onOpenFormulary={() => setIsFormularyModalOpen(true)}
      />

      <main id="main-content" className="mx-auto max-w-[1440px] space-y-4 px-4 py-5 sm:px-6">
        {shareImportStatus && (
          <div
            role="status"
            className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs ${
              shareImportStatus.kind === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                : 'border-red-200 bg-red-50 text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {shareImportStatus.kind === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>
                {shareImportStatus.kind === 'success'
                  ? `Imported shared institutional formulary: "${shareImportStatus.profileName}".`
                  : `Could not import shared formulary link: ${shareImportStatus.message}`}
              </span>
            </div>
            <button
              type="button"
              aria-label="Dismiss share import notice"
              onClick={dismissShareImportStatus}
              className="rounded p-1 hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <ClinicalDisclaimerBanner />

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_420px]">
          {/* Left Column: Rapid <5-min Clinical Workflow Cards */}
          <div className="space-y-5">
            <PatientAssessmentCard
              context={context}
              anthro={calc.anthro}
              anionGap={calc.anionGap}
              concomitant={calc.concomitant}
              onChangeContext={setContext}
            />

            <RegimenBuilderCard
              regimen={regimen}
              weightKg={calc.anthro.effectiveDosingWeightKg}
              targets={calc.targets}
              mcb2Products={formulary.mcb2Products}
              mcb3Products={formulary.mcb3Products}
              ileProducts={formulary.ileProducts}
              mcb2PreferredContainerMl={mcb2PreferredContainerMl}
              mcb2IleVolumeMlDay={mcb2IleVolumeMlDay}
              mcb3BagVolumeMl={mcb3BagVolumeMl}
              mcb3InfusedVolumeMl={mcb3InfusedVolumeMl}
              mcb2Result={calc.mcb2Result}
              mcb3Result={calc.mcb3Result}
              customResult={calc.customResult}
              onChangeRegimen={setRegimen}
              onChangeMcb2Container={setMcb2PreferredContainerMl}
              onChangeMcb2IleVolume={setMcb2IleVolumeMlDay}
              onChangeMcb3BagVolume={setMcb3BagVolumeMl}
              onChangeMcb3InfusedVolume={setMcb3InfusedVolumeMl}
            />

            <SaltBalancerPanel
              modality={regimen.modality}
              electrolytes={regimen.electrolytes}
              saltBreakdown={calc.customResult?.electrolyteBreakdown}
              mcb2Result={calc.mcb2Result}
              mcb3Result={calc.mcb3Result}
              serumBicarbonateMeqPerL={context.labs.bicarbonateMeqPerL}
              suggestedRatioPct={calc.clAcetateSuggestion.recommendedChloridePct}
              suggestedRatioRationale={`${calc.clAcetateSuggestion.acidBaseLabel} (${calc.clAcetateSuggestion.recommendedChloridePct}% Cl / ${calc.clAcetateSuggestion.recommendedAcetatePct}% Acetate)`}
              onChangeElectrolytes={(updater) =>
                setRegimen((prev) => ({
                  ...prev,
                  electrolytes: updater(prev.electrolytes),
                }))
              }
            />

            <AdditivesAndInsulinCard
              additives={regimen.additives}
              traceRecommendation={calc.traceRecommendation}
              insulinResult={calc.insulinResult}
              insulinOptions={insulinOptions}
              isTna={regimen.modality === 'custom_3in1_tna'}
              onChangeAdditives={(updater) =>
                setRegimen((prev) => ({
                  ...prev,
                  additives: updater(prev.additives),
                }))
              }
              onChangeInsulinOptions={setInsulinOptions}
            />

            <CyclicRampPanel
              protocol={regimen.cyclingProtocol}
              infusionDurationHours={regimen.infusionDurationHours}
              cyclingResult={calc.cyclingResult}
              onProtocolChange={(cyclingProtocol) =>
                setRegimen((prev) => ({
                  ...prev,
                  cyclingProtocol,
                  infusionDurationHours:
                    cyclingProtocol === 'continuous_24h'
                      ? 24
                      : prev.infusionDurationHours === 24
                        ? 12
                        : prev.infusionDurationHours,
                }))
              }
              onDurationChange={(infusionDurationHours) =>
                setRegimen((prev) => ({ ...prev, infusionDurationHours }))
              }
            />

            <section
              id="output-suite"
              aria-label="Copy-Ready EHR Order and RD Progress Note Suite"
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    6. Copy-Ready EHR Order &amp; RD Progress Note Suite
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Zero-PHI standardized ASPEN order &amp; customizable ADIME / SOAP notes
                  </p>
                </div>
                <div
                  role="tablist"
                  aria-label="Output suite view"
                  className="print:hidden inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800"
                >
                  <button
                    id="tab-ehr-order"
                    type="button"
                    role="tab"
                    aria-selected={outputTab === 'ehr'}
                    aria-controls="panel-ehr-order"
                    onClick={() => setOutputTab('ehr')}
                    className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                      outputTab === 'ehr'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    EHR Order Summary
                  </button>
                  <button
                    id="tab-rd-note"
                    type="button"
                    role="tab"
                    aria-selected={outputTab === 'note'}
                    aria-controls="panel-rd-note"
                    onClick={() => setOutputTab('note')}
                    className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                      outputTab === 'note'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    RD Progress Note
                  </button>
                </div>
              </div>

              {outputTab === 'ehr' ? (
                <div id="panel-ehr-order" role="tabpanel" aria-labelledby="tab-ehr-order">
                  <EhrOrderPreview
                    ehrOrderText={calc.ehrOrderText}
                    regimenLabel={calc.regimenLabel}
                    totalVolumeMl={calc.totalVolumeMl}
                    bagInfusionRateMlHr={calc.bagInfusionRateMlHr}
                    ileSeparateVolumeMl={calc.ileSeparateVolumeMl}
                    ileSeparateRateMlHr={calc.ileSeparateRateMlHr}
                    ileSeparateContainersPerDay={calc.ileSeparateContainersPerDay}
                    filterSpec={calc.adminStandards.filterSpec}
                    pnHangTimeHours={calc.adminStandards.pnHangTimeHours}
                    ileHangTimeHours={calc.adminStandards.ileHangTimeHours}
                    alertCount={calc.alerts.length}
                    hardStopCount={
                      calc.alerts.filter((a) => a.tier === 'HARD_STOP').length
                    }
                  />
                </div>
              ) : (
                <div id="panel-rd-note" role="tabpanel" aria-labelledby="tab-rd-note">
                  <ProgressNoteBuilder
                    renderedNote={liveBlockNoteText}
                    activeProfileId={activeProfileId}
                    autoProfileId={autoProfileId}
                    useSoapProfile={useSoapProfile}
                    onToggleSoapProfile={setUseSoapProfile}
                    onOpenStudio={() => setIsNoteStudioOpen(true)}
                    templates={preferences.activeFormulary.noteTemplateStatements}
                    onUpdateTemplates={(nextTemplates) =>
                      updateFormulary((prev) => ({
                        ...prev,
                        noteTemplateStatements: nextTemplates,
                      }))
                    }
                    onResetTemplates={() =>
                      updateFormulary((prev) => ({
                        ...prev,
                        noteTemplateStatements:
                          DEFAULT_FORMULARY_PROFILE.noteTemplateStatements,
                      }))
                    }
                  />
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Sticky Live Summary & Safety Guardrail Rail */}
          <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
            <StickySummaryCard
              calc={calc}
              route={context.route}
              customRdNoteText={liveBlockNoteText}
              onJumpToOutputSuite={handleJumpToOutputSuite}
            />
            <LiveGuardrailRail
              alerts={calc.alerts}
              caPhosScreen={calc.caPhosScreen}
              tnaScreen={calc.tnaScreen}
              efadResult={calc.efadResult}
            />
          </aside>
        </div>
      </main>

      <InstitutionalFormularyModal
        isOpen={isFormularyModalOpen}
        profile={preferences.activeFormulary}
        onClose={() => setIsFormularyModalOpen(false)}
        onSaveProfile={handleSaveFormulary}
        onResetDefault={handleResetFormulary}
      />

      <NoteTemplateStudioModal
        isOpen={isNoteStudioOpen}
        onClose={() => setIsNoteStudioOpen(false)}
        studio={studio}
        activeProfileId={activeProfileId}
        onSaveStudio={saveStudio}
        onResetStudio={resetStudio}
        liveCalc={calc}
        noteTemplates={preferences.activeFormulary.noteTemplateStatements}
      />
    </div>
  );
};

export default App;
