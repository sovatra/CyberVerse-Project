import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Cable,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  HardDrive,
  Layers,
  Network,
  Save,
  Search,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  CCTV_DISCOVERY_PORTS,
  ESSENTIAL_PORTS,
  OSI_LAYERS,
  RJ45_PINOUTS,
} from '../lib/itsProData';
import {
  buildRtspUrl,
  calculateCctvStorage,
  calculateIpv4Subnet,
  calculatePoeBudget,
  lookupMacOui,
  type CctvBrand,
} from '../lib/itsProEngines';
import type { SavedCctvProfile, SavedSubnetPreset } from '../lib/itsWorkspace';
import type { Language } from '../lib/types';
import { WifiSpeedTestCard } from './WifiSpeedTestCard';

function CopyBtn({
  text,
  lang,
  label,
}: {
  text: string;
  lang: Language;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable
    }
  };
  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/70 bg-slate-900/60 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 transition-colors hover:border-sky-400/50 hover:text-sky-300 whitespace-nowrap shrink-0"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-400" />
          <span>{lang === 'km' ? 'បានចម្លង' : 'Copied'}</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" />
          <span>{label ?? (lang === 'km' ? 'ចម្លង' : 'Copy')}</span>
        </>
      )}
    </button>
  );
}

export function NetworkBasicPanel({
  lang,
  savedPresets = [],
  onSavePreset,
  onDeletePreset,
}: {
  lang: Language;
  savedPresets?: SavedSubnetPreset[];
  onSavePreset?: (label: string, cidr: string) => void;
  onDeletePreset?: (id: string) => void;
}) {
  const isKm = lang === 'km';
  const [cidr, setCidr] = useState('192.168.10.25/24');
  const [presetLabel, setPresetLabel] = useState('');
  const [wireStd, setWireStd] = useState<'T568B' | 'T568A'>('T568B');
  const [activeLayer, setActiveLayer] = useState<number>(7);

  const subnet = useMemo(() => calculateIpv4Subnet(cidr), [cidr]);
  const selectedLayer = OSI_LAYERS.find((l) => l.layer === activeLayer) ?? OSI_LAYERS[0];

  return (
    <div className="space-y-6">
      {/* Live WiFi Speed Test (Cloudflare, Ookla Cambodia & MPTC QoS) */}
      <WifiSpeedTestCard lang={lang} />

      {/* IPv4 Subnet / CIDR Calculator */}
      <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-slate-100">
              <Network className="h-4 w-4 text-sky-400" />
              <span>{isKm ? 'ម៉ាស៊ីនគណនា IPv4 Subnet / CIDR' : 'IPv4 Subnet & CIDR Calculator'}</span>
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              {isKm
                ? 'គណនា Network, Broadcast, Mask, Wildcard, Usable Host និង Binary 32-bit ភ្លាមៗ'
                : 'Exact bitwise Network, Broadcast, Mask, Wildcard, Usable Range, Scope, and 32-bit Binary.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {['192.168.1.10/24', '10.10.0.1/26', '172.16.40.1/22', '10.0.0.1/30'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setCidr(preset)}
                className="rounded-xl border border-slate-700/60 bg-[#090C12] px-2.5 py-1 font-mono text-[11px] text-slate-300 transition-colors hover:border-sky-400/50 hover:text-sky-300"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <label htmlFor="its-cidr-input" className="text-xs font-medium text-slate-300 shrink-0">
            IPv4 / CIDR
          </label>
          <input
            id="its-cidr-input"
            type="text"
            value={cidr}
            onChange={(e) => setCidr(e.target.value)}
            placeholder="192.168.10.25/24"
            className="w-full max-w-xs rounded-xl border border-slate-800 bg-[#090C12] px-3.5 py-2 font-mono text-sm text-slate-100 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/50"
          />
          {onSavePreset && (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={presetLabel}
                onChange={(e) => setPresetLabel(e.target.value)}
                placeholder={isKm ? 'ឈ្មោះ Preset...' : 'Preset label...'}
                className="w-36 rounded-xl border border-slate-800 bg-[#090C12] px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
              <button
                type="button"
                disabled={!subnet.valid}
                onClick={() => {
                  onSavePreset(presetLabel.trim() || cidr.trim(), cidr.trim());
                  setPresetLabel('');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#090C12] hover:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-100 disabled:opacity-50 whitespace-nowrap transition-colors"
              >
                <Save className="h-3.5 w-3.5 text-sky-400" />
                <span>{isKm ? 'រក្សាទុក' : 'Save Preset'}</span>
              </button>
            </div>
          )}
          {subnet.valid && (
            <span className="text-xs text-slate-400">
              Class {subnet.ipClass} · {subnet.scope}
            </span>
          )}
        </div>

        {savedPresets.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-slate-400">
              {isKm ? 'Presets ដែលបានរក្សាទុក:' : 'Saved presets:'}
            </span>
            {savedPresets.map((p) => (
              <span
                key={p.id}
                className="inline-flex items-center gap-1 rounded-xl border border-sky-400/25 bg-sky-500/10 px-2.5 py-1 text-[11px]"
              >
                <button
                  type="button"
                  onClick={() => setCidr(p.cidr)}
                  className="font-medium text-sky-300 hover:underline whitespace-nowrap"
                >
                  {p.label} <span className="font-mono opacity-80">({p.cidr})</span>
                </button>
                {onDeletePreset && (
                  <button
                    type="button"
                    onClick={() => onDeletePreset(p.id)}
                    aria-label={`Delete preset ${p.label}`}
                    className="ml-0.5 text-slate-400 hover:text-red-400"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </span>
            ))}
          </div>
        )}

        {!subnet.valid ? (
          <p className="mt-3 text-xs text-amber-400">{subnet.error}</p>
        ) : (
          <>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                { label: isKm ? 'Network' : 'Network', value: `${subnet.networkAddress}/${subnet.prefix}` },
                { label: isKm ? 'Broadcast' : 'Broadcast', value: subnet.broadcastAddress },
                { label: isKm ? 'Subnet Mask' : 'Subnet Mask', value: subnet.subnetMask },
                { label: isKm ? 'Wildcard' : 'Wildcard Mask', value: subnet.wildcardMask },
                { label: isKm ? 'First Host' : 'First Usable', value: subnet.firstUsable },
                { label: isKm ? 'Last Host' : 'Last Usable', value: subnet.lastUsable },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-slate-800 bg-[#090C12] p-3">
                  <p className="text-[11px] text-slate-400">{item.label}</p>
                  <p className="mt-1 font-mono text-xs font-semibold tabular-nums text-slate-100 sm:text-sm">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-700/40 pt-4 text-xs">
              <div className="font-mono text-slate-300 tabular-nums">
                {isKm ? 'Host ប្រើបាន' : 'Usable Hosts'}:{' '}
                <strong className="text-sky-400">{subnet.usableHosts.toLocaleString()}</strong> /{' '}
                {subnet.totalHosts.toLocaleString()} total
              </div>
              <div className="space-y-1 font-mono text-[11px] text-slate-400 overflow-x-auto max-w-full">
                <div>IP   : {subnet.ipBinary}</div>
                <div>Mask : {subnet.maskBinary}</div>
                <div>Net  : {subnet.networkBinary}</div>
              </div>
            </div>
          </>
        )}
      </section>

      {/* RJ45 T568B / T568A Visual Diagram + OSI 7 Layers */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-slate-100">
              <Cable className="h-4 w-4 text-sky-400" />
              <span>{isKm ? 'លំដាប់ពណ៌ខ្សែ RJ45' : 'RJ45 Pinout Guide'}</span>
            </h3>
            <div className="inline-flex rounded-xl border border-slate-800 bg-[#090C12] p-0.5">
              {(['T568B', 'T568A'] as const).map((std) => (
                <button
                  key={std}
                  type="button"
                  onClick={() => setWireStd(std)}
                  aria-pressed={wireStd === std}
                  className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                    wireStd === std
                      ? 'bg-sky-500/20 text-sky-300'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {std}
                </button>
              ))}
            </div>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {wireStd === 'T568B'
              ? isKm
                ? 'ស្តង់ដារពេញនិយមបំផុតសម្រាប់ការិយាល័យ និង CCTV។'
                : 'Most widely used standard for offices, switches & IP cameras.'
              : isKm
                ? 'ប្រើម្ខាង A ម្ខាង B សម្រាប់ខ្សែ Crossover ចាស់ៗ។'
                : 'Pair T568A + T568B only when building legacy crossover cables.'}
          </p>

          <div className="mt-4 grid grid-cols-8 gap-1.5 rounded-xl border border-slate-800 bg-[#090C12] p-3">
            {RJ45_PINOUTS.map((p) => {
              const hex = wireStd === 'T568B' ? p.t568bHex : p.t568aHex;
              const stripe = wireStd === 'T568B' ? p.t568bStripe : p.t568aStripe;
              return (
                <div key={p.pin} className="flex flex-col items-center gap-1.5">
                  <span className="font-mono text-[10px] font-semibold text-slate-400">{p.pin}</span>
                  <div
                    className="h-14 w-full rounded-md border border-white/20 shadow-inner"
                    style={{
                      background: stripe
                        ? `repeating-linear-gradient(135deg, ${hex}, ${hex} 5px, #f8fafc 5px, #f8fafc 10px)`
                        : hex,
                    }}
                    aria-label={`Pin ${p.pin}: ${wireStd === 'T568B' ? p.t568bColor : p.t568aColor}`}
                  />
                  <span className="font-mono text-[9px] text-slate-400">{p.signal}</span>
                </div>
              );
            })}
          </div>

          <ul className="mt-4 divide-y divide-slate-800/60 text-xs">
            {RJ45_PINOUTS.map((p) => (
              <li key={p.pin} className="flex items-center justify-between py-1.5">
                <span className="font-mono text-slate-400">Pin {p.pin}</span>
                <span className="text-slate-200">{wireStd === 'T568B' ? p.t568bColor : p.t568aColor}</span>
                <span className="font-mono text-[11px] text-sky-400">{p.signal}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 sm:p-6">
          <h3 className="flex items-center gap-2 font-display text-base font-semibold text-slate-100">
            <Layers className="h-4 w-4 text-sky-400" />
            <span>{isKm ? 'ស្រទាប់ OSI 7 ជាន់' : 'OSI 7-Layer Quick Reference'}</span>
          </h3>
          <div className="mt-4 space-y-1.5">
            {OSI_LAYERS.map((l) => {
              const active = l.layer === activeLayer;
              return (
                <button
                  key={l.layer}
                  type="button"
                  onClick={() => setActiveLayer(l.layer)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                    active
                      ? 'bg-sky-500/20 text-sky-200 ring-1 ring-inset ring-sky-400/40'
                      : 'bg-[#090C12] text-slate-300 hover:bg-slate-800/50'
                  }`}
                >
                  <span className="flex items-center gap-2.5 font-medium">
                    <span className="font-mono text-[11px] text-sky-400">L{l.layer}</span>
                    <span>{l.name}</span>
                  </span>
                  <span className="truncate pl-3 font-mono text-[11px] text-slate-400">{l.pdu}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-4 rounded-xl border border-slate-800 bg-[#090C12] p-3.5 text-xs space-y-1.5">
            <p className="font-semibold text-slate-100">
              Layer {selectedLayer.layer}: {selectedLayer.name} · {selectedLayer.hardware}
            </p>
            <p className="font-mono text-[11px] text-sky-400">{selectedLayer.protocols}</p>
            <p className="text-slate-300">
              {isKm ? selectedLayer.troubleshootKm : selectedLayer.troubleshootEn}
            </p>
          </div>
        </section>
      </div>

      {/* Essential Ports */}
      <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 sm:p-6">
        <h3 className="font-display text-base font-semibold text-slate-100">
          {isKm ? 'ច្រក Network សំខាន់ៗ (Essential Ports)' : 'Essential Network Ports'}
        </h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-xs">
            <thead className="border-b border-slate-700/50 text-slate-400">
              <tr>
                <th className="py-2 pr-3 font-medium">Port</th>
                <th className="py-2 pr-3 font-medium">Protocol</th>
                <th className="py-2 pr-3 font-medium">Service</th>
                <th className="py-2 font-medium">{isKm ? 'មុខងារ' : 'Purpose'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {ESSENTIAL_PORTS.map((row) => (
                <tr key={row.port} className="hover:bg-slate-800/25">
                  <td className="py-2.5 pr-3 font-mono font-semibold tabular-nums text-sky-400">{row.port}</td>
                  <td className="py-2.5 pr-3 font-mono text-slate-400">{row.proto}</td>
                  <td className="py-2.5 pr-3 font-medium text-slate-100">{row.service}</td>
                  <td className="py-2.5 text-slate-300">{isKm ? row.noteKm : row.noteEn}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export function CctvSpecialistPanel({
  lang,
  savedProfiles = [],
  onSaveProfile,
  onDeleteProfile,
}: {
  lang: Language;
  savedProfiles?: SavedCctvProfile[];
  onSaveProfile?: (profile: Omit<SavedCctvProfile, 'id' | 'updatedAt'>) => void;
  onDeleteProfile?: (id: string) => void;
}) {
  const isKm = lang === 'km';
  const [profileName, setProfileName] = useState('');
  const [brand, setBrand] = useState<CctvBrand>('hikvision');
  const [host, setHost] = useState('192.168.1.64');
  const [port, setPort] = useState(554);
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [channel, setChannel] = useState(1);
  const [stream, setStream] = useState<'main' | 'sub'>('main');

  const [cameras, setCameras] = useState(8);
  const [bitrateMbps, setBitrateMbps] = useState(4);
  const [hoursPerDay, setHoursPerDay] = useState(24);
  const [days, setDays] = useState(30);

  const [poeCams, setPoeCams] = useState(8);
  const [wattsPerCam, setWattsPerCam] = useState(12.5);
  const [switchBudget, setSwitchBudget] = useState(120);

  const [macInput, setMacInput] = useState('44:47:CC:1A:2B:3C');

  const rtsp = useMemo(
    () => buildRtspUrl({ brand, host, port, username, password, channel, stream }),
    [brand, host, port, username, password, channel, stream]
  );
  const storage = useMemo(
    () => calculateCctvStorage({ cameras, bitrateMbps, hoursPerDay, days }),
    [cameras, bitrateMbps, hoursPerDay, days]
  );
  const poe = useMemo(
    () => calculatePoeBudget({ cameras: poeCams, wattsPerCamera: wattsPerCam, switchBudgetWatts: switchBudget }),
    [poeCams, wattsPerCam, switchBudget]
  );
  const macResult = useMemo(() => lookupMacOui(macInput), [macInput]);

  const loadProfile = (p: SavedCctvProfile) => {
    setBrand(p.brand);
    setHost(p.host);
    setPort(p.port);
    setCameras(p.cameras);
    setPoeCams(p.cameras);
    setBitrateMbps(p.bitrateMbps);
    setDays(p.days);
    setWattsPerCam(p.wattsPerCam);
    setSwitchBudget(p.switchBudget);
  };

  return (
    <div className="space-y-6">
      {/* Saved CCTV Site Profiles */}
      {onSaveProfile && (
        <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs">
              <p className="font-semibold text-slate-100">
                {isKm ? 'ការកំណត់ CCTV តាមទីតាំង (Saved Site Profiles)' : 'Saved CCTV Site Profiles'}
              </p>
              <p className="text-slate-400">
                {isKm
                  ? 'រក្សាទុក Brand, IP, ចំនួនកាមេរ៉ា, Bitrate & PoE (មិនរក្សាទុកពាក្យសម្ងាត់ឡើយ)។'
                  : 'Save camera count, bitrate, brand, and PoE budget locally or to your cloud account (passwords excluded).'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <input
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder={isKm ? 'ឈ្មោះទីតាំង (e.g. Branch A)...' : 'Site name (e.g. Branch A)...'}
                className="w-44 rounded-xl border border-slate-800 bg-[#090C12] px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  onSaveProfile({
                    name: profileName.trim() || `${brand.toUpperCase()} ${cameras}-Cam`,
                    brand,
                    host,
                    port,
                    cameras,
                    bitrateMbps,
                    days,
                    wattsPerCam,
                    switchBudget,
                  });
                  setProfileName('');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 whitespace-nowrap"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{isKm ? 'រក្សាទុក' : 'Save Site'}</span>
              </button>
            </div>
          </div>

          {savedProfiles.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {savedProfiles.map((p) => (
                <span
                  key={p.id}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/25 bg-sky-500/10 px-2.5 py-1.5 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => loadProfile(p)}
                    className="font-medium text-sky-300 hover:underline whitespace-nowrap"
                  >
                    {p.name} · <span className="font-mono text-[11px] opacity-80">{p.cameras}cam · {p.bitrateMbps}Mbps</span>
                  </button>
                  {onDeleteProfile && (
                    <button
                      type="button"
                      onClick={() => onDeleteProfile(p.id)}
                      aria-label={`Delete CCTV profile ${p.name}`}
                      className="text-slate-400 hover:text-red-400"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </span>
              ))}
            </div>
          )}
        </section>
      )}

      {/* RTSP Stream Builder */}
      <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 sm:p-6">
        <h3 className="flex items-center gap-2 font-display text-base font-semibold text-slate-100">
          <Camera className="h-4 w-4 text-sky-400" />
          <span>{isKm ? 'បង្កើត RTSP Stream URL & Probe' : 'RTSP Stream URL Builder & Probes'}</span>
        </h3>
        <p className="mt-1 text-xs text-slate-400">
          {isKm
            ? 'គាំទ្រ Hikvision, Dahua, Uniview, Tapo, Reolink, Axis & ONVIF ជាមួយ VLC / FFprobe'
            : 'Generates exact stream URLs and local VLC/FFprobe/OPTIONS test commands (password never leaves your browser).'}
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <label className="block text-xs text-slate-300">
            <span>{isKm ? 'ម៉ាក' : 'Brand'}</span>
            <select
              value={brand}
              onChange={(e) => setBrand(e.target.value as CctvBrand)}
              className="mt-1 w-full rounded-xl border border-slate-800 bg-[#090C12] px-2.5 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
            >
              <option value="hikvision">Hikvision / Ezviz</option>
              <option value="dahua">Dahua / IMOU</option>
              <option value="uniview">Uniview (UNV)</option>
              <option value="tapo">TP-Link Tapo</option>
              <option value="reolink">Reolink</option>
              <option value="axis">Axis</option>
              <option value="onvif">Generic ONVIF</option>
            </select>
          </label>
          <label className="block text-xs text-slate-300">
            <span>IP / Host</span>
            <input
              type="text"
              value={host}
              onChange={(e) => setHost(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-800 bg-[#090C12] px-2.5 py-2 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </label>
          <label className="block text-xs text-slate-300">
            <span>Port</span>
            <input
              type="number"
              value={port}
              onChange={(e) => setPort(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-slate-800 bg-[#090C12] px-2.5 py-2 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </label>
          <label className="block text-xs text-slate-300">
            <span>Username</span>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-800 bg-[#090C12] px-2.5 py-2 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </label>
          <label className="block text-xs text-slate-300">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="(optional)"
              className="mt-1 w-full rounded-xl border border-slate-800 bg-[#090C12] px-2.5 py-2 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-xs text-slate-300">
              <span>Ch</span>
              <input
                type="number"
                min={1}
                max={64}
                value={channel}
                onChange={(e) => setChannel(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-800 bg-[#090C12] px-2 py-2 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </label>
            <label className="block text-xs text-slate-300">
              <span>Stream</span>
              <select
                value={stream}
                onChange={(e) => setStream(e.target.value as 'main' | 'sub')}
                className="mt-1 w-full rounded-xl border border-slate-800 bg-[#090C12] px-2 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              >
                <option value="main">Main</option>
                <option value="sub">Sub</option>
              </select>
            </label>
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          {[
            { label: 'RTSP URL', value: rtsp.url, display: password ? rtsp.redactedUrl : rtsp.url },
            { label: 'FFprobe TCP Test', value: rtsp.ffmpegProbeCmd, display: rtsp.ffmpegProbeCmd },
            { label: 'RTSP OPTIONS Probe', value: rtsp.optionsProbeCmd, display: rtsp.optionsProbeCmd },
          ].map((row) => (
            <div
              key={row.label}
              className="flex flex-col gap-2 rounded-xl border border-slate-800 bg-[#090C12] p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-400">{row.label}</p>
                <code className="block overflow-x-auto whitespace-pre font-mono text-xs text-sky-300">
                  {row.display}
                </code>
              </div>
              <CopyBtn text={row.value} lang={lang} />
            </div>
          ))}
        </div>
      </section>

      {/* Storage + PoE Calculators */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 sm:p-6">
          <h3 className="flex items-center gap-2 font-display text-base font-semibold text-slate-100">
            <HardDrive className="h-4 w-4 text-sky-400" />
            <span>{isKm ? 'គណនាទំហំ HDD Storage (TB)' : 'NVR HDD Storage Calculator'}</span>
          </h3>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <label className="block text-xs text-slate-300">
              <span>{isKm ? 'ចំនួនកាមេរ៉ា' : 'Cameras'}</span>
              <input
                type="number"
                min={1}
                value={cameras}
                onChange={(e) => setCameras(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-800 bg-[#090C12] px-2.5 py-2 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </label>
            <label className="block text-xs text-slate-300">
              <span>Bitrate (Mbps)</span>
              <input
                type="number"
                min={0.5}
                step={0.5}
                value={bitrateMbps}
                onChange={(e) => setBitrateMbps(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-800 bg-[#090C12] px-2.5 py-2 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </label>
            <label className="block text-xs text-slate-300">
              <span>{isKm ? 'ម៉ោង/ថ្ងៃ' : 'Hrs / Day'}</span>
              <input
                type="number"
                min={1}
                max={24}
                value={hoursPerDay}
                onChange={(e) => setHoursPerDay(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-800 bg-[#090C12] px-2.5 py-2 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </label>
            <label className="block text-xs text-slate-300">
              <span>{isKm ? 'ចំនួនថ្ងៃ' : 'Days'}</span>
              <input
                type="number"
                min={1}
                max={365}
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-800 bg-[#090C12] px-2.5 py-2 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </label>
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
            {[
              { label: '1080p H.265 (2 Mbps)', val: 2 },
              { label: '4MP H.265 (4 Mbps)', val: 4 },
              { label: '4K H.265 (6 Mbps)', val: 6 },
              { label: '4K H.264 (8 Mbps)', val: 8 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setBitrateMbps(p.val)}
                className="rounded-lg border border-slate-700/60 bg-[#090C12] px-2.5 py-1 text-slate-300 hover:border-sky-400/50 hover:text-sky-300"
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-800 bg-[#090C12] p-3">
              <p className="text-[11px] text-slate-400">{isKm ? 'ប្រចាំថ្ងៃ' : 'Per Day'}</p>
              <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-100">
                {storage.dailyGigabytes} GB
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#090C12] p-3">
              <p className="text-[11px] text-slate-400">{isKm ? 'សរុបត្រូវការ' : 'Total Needed'}</p>
              <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-sky-400">
                {storage.totalTerabytes} TB
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#090C12] p-3">
              <p className="text-[11px] text-slate-400">{isKm ? 'ណែនាំ HDD' : 'Recommended'}</p>
              <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-emerald-400">
                {storage.recommendedDriveTb} TB
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 sm:p-6">
          <h3 className="flex items-center gap-2 font-display text-base font-semibold text-slate-100">
            <Zap className="h-4 w-4 text-sky-400" />
            <span>{isKm ? 'គណនាថាមពល PoE Switch (W)' : 'PoE Power Budget Calculator'}</span>
          </h3>
          <div className="mt-4 grid grid-cols-3 gap-3">
            <label className="block text-xs text-slate-300">
              <span>{isKm ? 'កាមេរ៉ា' : 'Cameras'}</span>
              <input
                type="number"
                min={0}
                value={poeCams}
                onChange={(e) => setPoeCams(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-800 bg-[#090C12] px-2.5 py-2 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </label>
            <label className="block text-xs text-slate-300">
              <span>W / Cam</span>
              <input
                type="number"
                min={1}
                step={0.5}
                value={wattsPerCam}
                onChange={(e) => setWattsPerCam(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-800 bg-[#090C12] px-2.5 py-2 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </label>
            <label className="block text-xs text-slate-300">
              <span>Switch (W)</span>
              <input
                type="number"
                min={10}
                value={switchBudget}
                onChange={(e) => setSwitchBudget(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-800 bg-[#090C12] px-2.5 py-2 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </label>
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
            {[
              { label: '802.3af (15.4W)', val: 15.4 },
              { label: '802.3at PoE+ (30W)', val: 30 },
              { label: 'Dome / Bullet (7W)', val: 7 },
              { label: 'PTZ (25W)', val: 25 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setWattsPerCam(p.val)}
                className="rounded-lg border border-slate-700/60 bg-[#090C12] px-2.5 py-1 text-slate-300 hover:border-sky-400/50 hover:text-sky-300"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="mt-4 space-y-2.5">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800/80">
              <div
                className={`h-full transition-all ${
                  poe.overloaded ? 'bg-red-500' : poe.warning ? 'bg-amber-400' : 'bg-emerald-400'
                }`}
                style={{ width: `${Math.min(100, poe.utilizationPct)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono tabular-nums text-slate-200">
                {poe.requiredWatts}W / {poe.switchBudgetWatts}W ({poe.utilizationPct}%)
              </span>
              <span
                className={`inline-flex items-center gap-1 font-medium ${
                  poe.overloaded ? 'text-red-400' : poe.warning ? 'text-amber-400' : 'text-emerald-400'
                }`}
              >
                {poe.overloaded ? (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>
                      {isKm ? 'លើសកម្លាំង!' : 'Overloaded'} ({poe.headroomWatts}W)
                    </span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>
                      {isKm ? 'នៅសល់' : 'Headroom'}: +{poe.headroomWatts}W
                    </span>
                  </>
                )}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* MAC OUI Vendor Lookup + Camera Ports */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 sm:p-6">
          <h3 className="flex items-center gap-2 font-display text-base font-semibold text-slate-100">
            <Search className="h-4 w-4 text-sky-400" />
            <span>{isKm ? 'ស្វែងរកម៉ាកតាម MAC OUI' : 'MAC OUI Vendor Lookup'}</span>
          </h3>
          <input
            type="text"
            value={macInput}
            onChange={(e) => setMacInput(e.target.value)}
            placeholder="44:47:CC:1A:2B:3C"
            className="mt-3 w-full rounded-xl border border-slate-800 bg-[#090C12] px-3.5 py-2 font-mono text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
          />
          <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
            {['44:47:CC', 'A0:BD:1D', '48:EA:63', 'EC:71:DB', '50:C7:BF', '78:8A:20'].map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setMacInput(`${ex}:00:11:22`)}
                className="rounded-lg border border-slate-700/60 bg-[#090C12] px-2.5 py-1 font-mono text-slate-300 hover:border-sky-400/50 hover:text-sky-300"
              >
                {ex}
              </button>
            ))}
          </div>
          <div className="mt-4 rounded-xl border border-slate-800 bg-[#090C12] p-3.5 text-xs">
            <p className="font-mono text-[11px] text-slate-400">
              {macResult.normalizedPrefix || '—'} · {macResult.category}
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-100">{macResult.vendor}</p>
          </div>
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 sm:p-6">
          <h3 className="font-display text-base font-semibold text-slate-100">
            {isKm ? 'ច្រកស្វែងរកកាមេរ៉ា & NVR' : 'Camera & NVR Discovery Ports'}
          </h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-700/50 text-slate-400">
                <tr>
                  <th className="py-2 pr-3 font-medium">Port</th>
                  <th className="py-2 pr-3 font-medium">Vendor</th>
                  <th className="py-2 font-medium">{isKm ? 'តួនាទី' : 'Usage'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {CCTV_DISCOVERY_PORTS.map((row) => (
                  <tr key={row.port}>
                    <td className="py-2 pr-3 font-mono font-semibold text-sky-400">{row.port}</td>
                    <td className="py-2 pr-3 text-slate-100">{row.vendor}</td>
                    <td className="py-2 text-slate-300">{isKm ? row.purposeKm : row.purposeEn}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
