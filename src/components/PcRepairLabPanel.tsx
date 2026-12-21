import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clipboard,
  Download,
  Laptop,
  Monitor,
  Server,
  Terminal,
  Wrench,
} from 'lucide-react';
import { downloadTextFile } from '../lib/incidentResponse';
import {
  buildRepairTicketCsv,
  getPcCommandsForSymptomAndOs,
  getPcSymptomsForOs,
} from '../lib/universalRepairData';
import type { Language, OsFamily } from '../lib/types';

interface PcRepairLabPanelProps {
  defaultOs: OsFamily;
  lang: Language;
}

const STORAGE_KEY = 'cyberverse_pc_repair_steps_v1';

const OS_TABS: Array<{ id: OsFamily; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'windows', label: 'Windows', icon: Monitor },
  { id: 'macos', label: 'macOS', icon: Laptop },
  { id: 'linux', label: 'Linux', icon: Terminal },
  { id: 'other', label: 'Other OS', icon: Server },
];

export function PcRepairLabPanel({ defaultOs, lang }: PcRepairLabPanelProps) {
  const [osFamily, setOsFamily] = useState<OsFamily>(defaultOs);
  const [selectedSymptomId, setSelectedSymptomId] = useState<string>('pc-system-corrupt');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [modelInput, setModelInput] = useState('');
  const [techNotes, setTechNotes] = useState('');
  const [checkedSteps, setCheckedSteps] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const symptoms = useMemo(() => getPcSymptomsForOs(osFamily), [osFamily]);
  const activeSymptom = useMemo(
    () => symptoms.find((s) => s.id === selectedSymptomId) ?? symptoms[0],
    [symptoms, selectedSymptomId]
  );
  const commands = useMemo(
    () => getPcCommandsForSymptomAndOs(activeSymptom, osFamily),
    [activeSymptom, osFamily]
  );

  const handleToggleStep = (key: string) => {
    setCheckedSteps((prev) => {
      const next = prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key];
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleCopy = async (id: string, command: string) => {
    try {
      await navigator.clipboard.writeText(command);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      setCopiedId(null);
    }
  };

  const handleExportTicket = () => {
    const completed = activeSymptom.steps
      .filter((s) => checkedSteps.includes(`${osFamily}:${s.id}`))
      .map((s) => (lang === 'km' ? s.km : s.en));
    const csv = buildRepairTicketCsv({
      deviceCategory: 'Computer',
      brandOrOs: osFamily.toUpperCase(),
      model: modelInput.trim() || `${osFamily.toUpperCase()} Workstation`,
      symptomTitle: lang === 'km' ? activeSymptom.titleKm : activeSymptom.titleEn,
      completedSteps: completed,
      technicianNotes: techNotes.trim(),
    });
    downloadTextFile(
      `CyberVerse-PC-Repair-${osFamily}-${new Date().toISOString().slice(0, 10)}.csv`,
      csv,
      'text/csv;charset=utf-8'
    );
  };

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-slate-800/90 bg-[#111827] p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-100">
              {lang === 'km'
                ? 'មន្ទីរពិសោធន៍ជួសជុលកុំព្យូទ័រ (Windows · macOS · Linux · Other OS)'
                : 'Cross-OS Computer Repair Lab'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              {lang === 'km'
                ? 'ជ្រើសប្រព័ន្ធប្រតិបត្តិការ និងបញ្ហា ដើម្បីទទួលបានជំហានដោះស្រាយ និងពាក្យបញ្ជាជួសជុលសុវត្ថិភាព។'
                : 'Pick the operating system and symptom to run safe step-by-step repair checklists and copy-ready commands.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-1 rounded-md border border-slate-800 bg-[#0B1120] p-1">
            {OS_TABS.map((item) => {
              const Icon = item.icon;
              const active = osFamily === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setOsFamily(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active ? 'bg-slate-800 text-sky-300' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-800/80 pt-4">
          {symptoms.map((sym) => {
            const active = sym.id === activeSymptom.id;
            return (
              <button
                key={sym.id}
                type="button"
                onClick={() => setSelectedSymptomId(sym.id)}
                className={`rounded-md border px-3 py-1.5 text-left text-xs font-medium transition-colors whitespace-normal sm:whitespace-nowrap ${
                  active
                    ? 'border-sky-400 bg-sky-500/15 text-sky-300'
                    : 'border-slate-800 bg-[#0B1120] text-slate-300 hover:border-slate-700 hover:bg-slate-800'
                }`}
              >
                {lang === 'km' ? sym.titleKm : sym.titleEn}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-md border border-amber-700/40 bg-amber-950/15 px-3.5 py-2.5 text-xs text-amber-200">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span>
            {lang === 'km'
              ? 'ដើម្បីសុវត្ថិភាព កម្មវិធី Browser មិនដំណើរការពាក្យបញ្ជា Admin ដោយស្ងាត់ស្ងៀមឡើយ។ សូម Copy ទៅ Paste ក្នុង Terminal / PowerShell ដែលអ្នកអនុញ្ញាត។'
              : 'For safety, browsers never execute privileged OS commands silently. Copy and run these commands in your own authorized terminal or PowerShell session.'}
          </span>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="space-y-4 rounded-lg border border-slate-800/90 bg-[#111827] p-5 lg:col-span-7">
          <div className="flex items-center gap-2">
            <Wrench className="h-4 w-4 text-sky-400" />
            <h4 className="font-display text-sm font-semibold text-slate-100">
              {lang === 'km' ? activeSymptom.titleKm : activeSymptom.titleEn}
            </h4>
          </div>
          <p className="text-xs text-slate-400">
            {lang === 'km' ? activeSymptom.symptomKm : activeSymptom.symptomEn}
          </p>

          <ul className="divide-y divide-slate-800/70 rounded-md border border-slate-800 bg-[#0B1120]">
            {activeSymptom.steps.map((step) => {
              const key = `${osFamily}:${step.id}`;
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

          <div className="space-y-2.5 pt-2">
            <p className="text-xs font-semibold text-slate-200">
              {lang === 'km' ? 'ពាក្យបញ្ជាជួសជុល (Copy & Run)' : 'Copy-Ready Repair Commands'}
            </p>
            <div className="divide-y divide-slate-800/70 rounded-md border border-slate-800 bg-[#0B1120]">
              {commands.map((cmd) => (
                <div
                  key={cmd.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-medium text-slate-100">
                        {lang === 'km' ? cmd.labelKm : cmd.labelEn}
                      </span>
                      <span
                        className={`font-mono text-[10px] uppercase ${
                          cmd.requiresAdmin ? 'text-amber-400' : 'text-emerald-400'
                        }`}
                      >
                        {cmd.requiresAdmin ? 'Admin / sudo' : 'User safe'}
                      </span>
                    </div>
                    <code className="mt-1.5 block overflow-x-auto rounded border border-slate-800 bg-[#111827] px-3 py-1.5 font-mono text-xs text-sky-300">
                      {cmd.command}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopy(cmd.id, cmd.command)}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md border border-slate-700 bg-[#111827] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
                  >
                    {copiedId === cmd.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Clipboard className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-lg border border-slate-800/90 bg-[#111827] p-5 lg:col-span-5">
          <h4 className="font-display text-sm font-semibold text-slate-100">
            {lang === 'km' ? 'បង្កើតសំបុត្រជួសជុលកុំព្យូទ័រ (CSV)' : 'PC Repair Ticket Export'}
          </h4>
          <p className="mt-0.5 text-xs text-slate-400">
            {lang === 'km'
              ? 'ទាញយករបាយការណ៍ការជួសជុលកុំព្យូទ័រ ទុកផ្ញើជូនអតិថិជន ឬក្រុមការងារ។'
              : 'Export a local, formula-safe repair log documenting model, OS, completed steps, and notes.'}
          </p>

          <div className="mt-4 space-y-3 text-xs">
            <label className="block">
              <span className="text-slate-400">
                {lang === 'km' ? 'ម៉ាក / ម៉ូដែលកុំព្យូទ័រ' : 'PC / Laptop Model'}
              </span>
              <input
                type="text"
                value={modelInput}
                onChange={(e) => setModelInput(e.target.value)}
                placeholder="e.g. ThinkPad X1 / MacBook Pro M3"
                className="mt-1 w-full rounded-md border border-slate-700 bg-[#0B1120] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-slate-400">
                {lang === 'km' ? 'កំណត់ចំណាំអ្នកជួសជុល' : 'Technician Notes'}
              </span>
              <textarea
                rows={4}
                value={techNotes}
                onChange={(e) => setTechNotes(e.target.value)}
                placeholder={
                  lang === 'km'
                    ? 'ឧ. បានដំណើរការ DISM និង sfc /scannow រួច Restart ដើរធម្មតា...'
                    : 'e.g. DISM + sfc restored missing system files; SMART check passed...'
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
                {lang === 'km' ? 'ទាញយក PC Repair Ticket (CSV)' : 'Download PC Repair Ticket (CSV)'}
              </span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
