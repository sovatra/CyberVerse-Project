import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clipboard,
  Download,
  Smartphone,
  Tablet,
  Wrench,
} from 'lucide-react';
import { downloadTextFile } from '../lib/incidentResponse';
import {
  buildRepairTicketCsv,
  getBrandById,
  UNIVERSAL_DEVICE_BRANDS,
  UNIVERSAL_PHONE_SYMPTOMS,
  type RepairDeviceBrandId,
} from '../lib/universalRepairData';
import type { Language } from '../lib/types';

interface UniversalMobileRepairPanelProps {
  lang: Language;
}

const STORAGE_KEY = 'cyberverse_universal_mobile_steps_v1';

export function UniversalMobileRepairPanel({ lang }: UniversalMobileRepairPanelProps) {
  const [selectedBrandId, setSelectedBrandId] = useState<RepairDeviceBrandId>('iphone');
  const [selectedSymptomId, setSelectedSymptomId] = useState<string>(
    UNIVERSAL_PHONE_SYMPTOMS[0]?.id ?? ''
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [modelInput, setModelInput] = useState('');
  const [serialLast4, setSerialLast4] = useState('');
  const [techNotes, setTechNotes] = useState('');
  const [checkedSteps, setCheckedSteps] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const brand = useMemo(() => getBrandById(selectedBrandId), [selectedBrandId]);
  const symptom = useMemo(
    () =>
      UNIVERSAL_PHONE_SYMPTOMS.find((s) => s.id === selectedSymptomId) ??
      UNIVERSAL_PHONE_SYMPTOMS[0],
    [selectedSymptomId]
  );

  const handleToggleStep = (stepKey: string) => {
    setCheckedSteps((prev) => {
      const next = prev.includes(stepKey)
        ? prev.filter((item) => item !== stepKey)
        : [...prev, stepKey];
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      setCopiedKey(null);
    }
  };

  const handleExportTicket = () => {
    const completedForSymptom = symptom.steps
      .filter((s) => checkedSteps.includes(`${brand.id}:${s.id}`))
      .map((s) => (lang === 'km' ? s.km : s.en));
    const csv = buildRepairTicketCsv({
      deviceCategory: brand.category === 'tablet' ? 'iPad / Tablet' : 'Phone',
      brandOrOs: `${brand.name} (${brand.osLabel})`,
      model: modelInput.trim() || brand.name,
      serialLast4: serialLast4.trim(),
      symptomTitle: lang === 'km' ? symptom.titleKm : symptom.titleEn,
      completedSteps: completedForSymptom,
      technicianNotes: techNotes.trim(),
    });
    downloadTextFile(
      `CyberVerse-Repair-Ticket-${brand.id}-${new Date().toISOString().slice(0, 10)}.csv`,
      csv,
      'text/csv;charset=utf-8'
    );
  };

  const completedCount = symptom.steps.filter((s) =>
    checkedSteps.includes(`${brand.id}:${s.id}`)
  ).length;

  return (
    <div className="space-y-5">
      {/* Brand Selector including dedicated iPad */}
      <section className="rounded-lg border border-slate-800/90 bg-[#111827] p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-100">
              {lang === 'km'
                ? 'មជ្ឈមណ្ឌលជួសជុលទូរស័ព្ទគ្រប់ម៉ូដែល និង iPad'
                : 'Universal Phone & iPad Repair Directory'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              {lang === 'km'
                ? 'ជ្រើសម៉ាកទូរស័ព្ទ ឬ iPad ដើម្បីមើលប៊ូតុង Force Restart, Recovery, DFU, Fastboot និងកូដតេស្ត។'
                : 'Select any phone brand or iPad to inspect hardware button combos, recovery modes, and diagnostic codes.'}
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-400 shrink-0">
            {UNIVERSAL_DEVICE_BRANDS.length}{' '}
            {lang === 'km' ? 'ម៉ាក/ប្រព័ន្ធ' : 'platforms'}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Select device brand">
          {UNIVERSAL_DEVICE_BRANDS.map((item) => {
            const active = item.id === brand.id;
            const Icon = item.category === 'tablet' ? Tablet : Smartphone;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedBrandId(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'border-sky-400 bg-sky-500/15 text-sky-300'
                    : 'border-slate-800 bg-[#0B1120] text-slate-300 hover:border-slate-700 hover:bg-slate-800'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.name}</span>
              </button>
            );
          })}
        </div>

        {/* Selected Brand Hardware Combos */}
        <div className="mt-5 border-t border-slate-800/80 pt-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h4 className="font-display text-sm font-semibold text-slate-100">
                {brand.name} <span className="font-normal text-slate-400">· {brand.osLabel}</span>
              </h4>
              <p className="mt-0.5 text-xs text-slate-400">
                {lang === 'km' ? brand.variantsNoteKm : brand.variantsNoteEn}
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {brand.combos.map((combo) => (
              <div
                key={combo.modeEn}
                className="rounded-md border border-slate-800 bg-[#0B1120] p-4"
              >
                <p className="text-xs font-semibold text-sky-400">
                  {lang === 'km' ? combo.modeKm : combo.modeEn}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                  {lang === 'km' ? combo.stepsKm : combo.stepsEn}
                </p>
              </div>
            ))}
          </div>

          {brand.extraCodes.length > 0 && (
            <div className="mt-4 divide-y divide-slate-800/70 rounded-md border border-slate-800 bg-[#0B1120]">
              {brand.extraCodes.map((entry) => {
                const key = `${brand.id}:${entry.code}`;
                return (
                  <div
                    key={key}
                    className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-xs font-semibold text-sky-400">
                        {entry.code}
                      </span>
                      <span className="ml-2 text-xs text-slate-300">
                        {lang === 'km' ? entry.labelKm : entry.labelEn}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopy(key, entry.code)}
                      className="inline-flex shrink-0 items-center justify-center gap-1 rounded border border-slate-700 bg-[#111827] px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
                    >
                      {copiedKey === key ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Clipboard className="h-3 w-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-4 flex items-start gap-2 rounded-md border border-amber-700/40 bg-amber-950/15 px-3.5 py-2.5 text-xs text-amber-200">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span>{lang === 'km' ? brand.safetyNoteKm : brand.safetyNoteEn}</span>
          </div>
        </div>
      </section>

      {/* Interactive Symptom Troubleshooter & Repair Ticket */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="rounded-lg border border-slate-800/90 bg-[#111827] p-5 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-sky-400" />
              <h3 className="font-display text-sm font-semibold text-slate-100">
                {lang === 'km'
                  ? 'ដោះស្រាយបញ្ហាតាមរោគសញ្ញា (Interactive Checklist)'
                  : 'Symptom-to-Fix Repair Checklist'}
              </h3>
            </div>
            <span className="font-mono text-xs tabular-nums text-sky-400">
              {completedCount}/{symptom.steps.length}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {UNIVERSAL_PHONE_SYMPTOMS.map((item) => {
              const active = item.id === symptom.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedSymptomId(item.id)}
                  className={`rounded-md px-2.5 py-1.5 text-left text-xs font-medium transition-colors whitespace-normal sm:whitespace-nowrap ${
                    active
                      ? 'bg-slate-800 text-sky-300'
                      : 'bg-[#0B1120] text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                >
                  {lang === 'km' ? item.titleKm : item.titleEn}
                </button>
              );
            })}
          </div>

          <p className="mt-4 text-xs text-slate-400">
            {lang === 'km' ? symptom.symptomKm : symptom.symptomEn}
          </p>

          <ul className="mt-3 divide-y divide-slate-800/70 rounded-md border border-slate-800 bg-[#0B1120]">
            {symptom.steps.map((step) => {
              const key = `${brand.id}:${step.id}`;
              const checked = checkedSteps.includes(key);
              return (
                <li key={key} className="p-3.5">
                  <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleStep(key)}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-600 bg-[#111827] accent-sky-500"
                    />
                    <span className={checked ? 'text-slate-500 line-through' : 'text-slate-200'}>
                      {lang === 'km' ? step.km : step.en}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Local Repair Ticket CSV Export */}
        <section className="rounded-lg border border-slate-800/90 bg-[#111827] p-5 lg:col-span-5">
          <h3 className="font-display text-sm font-semibold text-slate-100">
            {lang === 'km' ? 'បង្កើតសំបុត្រជួសជុល (Repair Ticket)' : 'Local Repair Ticket Export'}
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            {lang === 'km'
              ? 'រក្សាទុកកំណត់ត្រាជួសជុលទូរស័ព្ទ/iPad ជាឯកសារ CSV (100% លើម៉ាស៊ីនអ្នក)។'
              : 'Document the model, checked steps, and notes into a formula-safe CSV handoff ticket.'}
          </p>

          <div className="mt-4 space-y-3 text-xs">
            <label className="block">
              <span className="text-slate-400">
                {lang === 'km' ? 'ម៉ូដែល (ឧ. iPad Pro M2 / S24 Ultra)' : 'Model (e.g. iPad Pro M2 / S24 Ultra)'}
              </span>
              <input
                type="text"
                value={modelInput}
                onChange={(e) => setModelInput(e.target.value)}
                placeholder={brand.name}
                className="mt-1 w-full rounded-md border border-slate-700 bg-[#0B1120] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-slate-400">
                {lang === 'km' ? 'Serial / IMEI 4 ខ្ទង់ចុងក្រោយ (ស្រេចចិត្ត)' : 'Serial / IMEI Last 4 Digits (Optional)'}
              </span>
              <input
                type="text"
                maxLength={16}
                value={serialLast4}
                onChange={(e) => setSerialLast4(e.target.value)}
                placeholder="e.g. 4821"
                className="mt-1 w-full rounded-md border border-slate-700 bg-[#0B1120] px-3 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-slate-400">
                {lang === 'km' ? 'កំណត់ចំណាំអ្នកជួសជុល' : 'Technician Notes'}
              </span>
              <textarea
                rows={3}
                value={techNotes}
                onChange={(e) => setTechNotes(e.target.value)}
                placeholder={
                  lang === 'km'
                    ? 'ឧ. បានសម្អាតរន្ធសាក និងតេស្តដុំ 20W PD ដំណើរការល្អ...'
                    : 'e.g. Port lint cleared, tested 20W PD charging brick and speaker tone...'
                }
                className="mt-1 w-full rounded-md border border-slate-700 bg-[#0B1120] p-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </label>

            <button
              type="button"
              onClick={handleExportTicket}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400"
            >
              <Download className="h-3.5 w-3.5" />
              <span>
                {lang === 'km' ? 'ទាញយក Repair Ticket (CSV)' : 'Download Repair Ticket (CSV)'}
              </span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
