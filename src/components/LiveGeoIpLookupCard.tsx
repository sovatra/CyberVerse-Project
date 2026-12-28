import React, { useState } from 'react';
import { Check, Copy, FileWarning, Globe2, Loader2, MapPin, Plus, Search } from 'lucide-react';
import type { AbuseContactResult } from '../lib/abuseReport';
import type { LiveGeoIpResult } from '../lib/liveSecurityApis';
import type { UnifiedScanEntry } from '../lib/realWorkspace';
import type { Language } from '../lib/types';

interface LiveGeoIpLookupCardProps {
  lang?: Language;
  onLogRealIpIncident?: (result: LiveGeoIpResult) => void;
  onRecordScan?: (entry: UnifiedScanEntry) => void;
}

export function LiveGeoIpLookupCard({ lang = 'en', onLogRealIpIncident, onRecordScan }: LiveGeoIpLookupCardProps) {
  const km = lang === 'km';
  const [ipInput, setIpInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<LiveGeoIpResult | null>(null);
  const [loggedIp, setLoggedIp] = useState<string | null>(null);
  const [abuseLoading, setAbuseLoading] = useState(false);
  const [abuseError, setAbuseError] = useState('');
  const [abuseInfo, setAbuseInfo] = useState<AbuseContactResult | null>(null);
  const [copiedReport, setCopiedReport] = useState(false);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = ipInput.trim();
    if (!cleaned) {
      setError(km ? 'សូមបញ្ចូល Public IP (ឧ. 8.8.8.8 ឬ 1.1.1.1)' : 'Enter a public IPv4 or IPv6 address (e.g. 8.8.8.8).');
      return;
    }
    setLoading(true);
    setError('');
    setLoggedIp(null);
    setAbuseInfo(null);
    setAbuseError('');
    try {
      const res = await fetch('/api/geoip-lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ip: cleaned }),
      });
      const json = (await res.json()) as LiveGeoIpResult & { error?: string };
      if (!res.ok) {
        setError(json.error || `Lookup failed (HTTP ${res.status})`);
        setResult(null);
        return;
      }
      setResult(json);
      const loc = [json.city, json.country].filter(Boolean).join(', ');
      onRecordScan?.({
        id: `GEO-${Date.now().toString(36).toUpperCase()}`,
        kind: 'geoip',
        target: json.ip,
        score: null,
        findingsCount: 1,
        severity: 'info',
        summary: `${loc || 'Public IP'} · ${json.asn || json.isp}`,
        createdAt: json.checkedAt,
      });
    } catch {
      setError(km ? 'មិនអាចភ្ជាប់ទៅ GeoIP API បានទេ។' : 'Unable to reach /api/geoip-lookup right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleLookupAbuse = async () => {
    if (!result) return;
    setAbuseLoading(true);
    setAbuseError('');
    setCopiedReport(false);
    try {
      const res = await fetch('/api/defense/abuse-contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ip: result.ip }),
      });
      const json = (await res.json()) as AbuseContactResult & { error?: string };
      if (!res.ok) {
        setAbuseError(json.error || `RDAP lookup failed (HTTP ${res.status})`);
        return;
      }
      setAbuseInfo(json);
    } catch {
      setAbuseError(
        km
          ? 'មិនអាចទាញយកទំនាក់ទំនង RDAP បានទេ។'
          : 'Unable to reach /api/defense/abuse-contact right now.'
      );
    } finally {
      setAbuseLoading(false);
    }
  };

  const handleCopyReport = async () => {
    if (!abuseInfo) return;
    try {
      await navigator.clipboard.writeText(
        `To: ${abuseInfo.abuseEmails.join(', ') || '(see RDAP record)'}\nSubject: ${abuseInfo.reportSubject}\n\n${abuseInfo.reportBody}`
      );
      setCopiedReport(true);
      window.setTimeout(() => setCopiedReport(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <section
      aria-label={km ? 'ស្វែងរកទីតាំង IP ផ្ទាល់' : 'Live Public IP GeoIP Lookup'}
      className="rounded-xl border border-slate-800 bg-[#0E131B] p-5"
      data-testid="live-geoip-lookup"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-800/80 pb-3.5">
        <div>
          <div className="flex items-center gap-2">
            <Globe2 className="h-4 w-4 text-cyan-400" />
            <h2 className="font-display text-sm font-semibold text-slate-100">
              {km ? 'ពិនិត្យទីតាំង IP ពិត (Live GeoIP & Reverse DNS)' : 'Live IP Intelligence & Reverse DNS'}
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            {km
              ? 'ទាញយកប្រទេស ទីក្រុង ASN ISP និង PTR Hostname ពិតពី ipwho.is + DNS (រាំងខ្ទប់ IP ឯកជន)'
              : 'Real public IP lookup via ipwho.is and live reverse DNS PTR. Private and loopback IPs are blocked.'}
          </p>
        </div>
        <div className="flex gap-1.5">
          {['8.8.8.8', '1.1.1.1'].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => setIpInput(sample)}
              className="rounded-md border border-slate-700 bg-[#090C12] px-2.5 py-1 font-mono text-[10px] text-slate-300 hover:bg-slate-800 hover:text-cyan-300"
            >
              {sample}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleLookup} className="mt-3.5 flex flex-col gap-2 sm:flex-row">
        <label htmlFor="live-geoip-input" className="sr-only">
          Public IP address
        </label>
        <input
          id="live-geoip-input"
          type="text"
          value={ipInput}
          onChange={(e) => setIpInput(e.target.value)}
          placeholder="8.8.8.8 or 2606:4700:4700::1111"
          spellCheck={false}
          autoComplete="off"
          className="flex-1 rounded-lg border border-slate-700 bg-[#090C12] px-3.5 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:opacity-55"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
          <span>{km ? 'ពិនិត្យ IP' : 'Lookup IP'}</span>
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-2.5 text-xs font-medium text-red-400">
          {error}
        </p>
      )}

      {result && (
        <div className="mt-4 space-y-3 rounded-lg border border-slate-800 bg-[#090C12] p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                <span className="font-mono text-sm font-semibold text-slate-100">{result.ip}</span>
                <span className="font-mono text-[11px] text-emerald-400">{result.asn}</span>
              </div>
              <p className="text-xs text-slate-200">
                {[result.city, result.region, result.country].filter(Boolean).join(', ')}
                {result.countryCode ? ` (${result.countryCode})` : ''}
              </p>
              <p className="text-[11px] text-slate-400">
                ISP: <span className="text-slate-200">{result.isp}</span>
                {result.org && result.org !== result.isp ? ` · ${result.org}` : ''}
              </p>
              <p className="font-mono text-[11px] text-slate-400">
                PTR: <span className="text-cyan-400">{result.reverseDns || 'No PTR record'}</span>
                {result.latitude !== null && result.longitude !== null
                  ? ` · (${result.latitude.toFixed(2)}, ${result.longitude.toFixed(2)})`
                  : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleLookupAbuse}
                disabled={abuseLoading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0E131B] px-3 py-1.5 text-xs font-medium text-amber-300 hover:bg-slate-800 disabled:opacity-55"
              >
                {abuseLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileWarning className="h-3.5 w-3.5" />}
                <span>{km ? 'របាយការណ៍ ISP (RDAP)' : 'ISP Abuse Contact'}</span>
              </button>

              {onLogRealIpIncident && (
                <button
                  type="button"
                  onClick={() => {
                    onLogRealIpIncident(result);
                    setLoggedIp(result.ip);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0E131B] px-3 py-1.5 text-xs font-medium text-cyan-300 hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>
                    {loggedIp === result.ip
                      ? km
                        ? 'បានបញ្ចូល!'
                        : 'Added to Feed'
                      : km
                        ? 'កត់ត្រាទៅ Threat Feed'
                        : 'Log to Threat Feed'}
                  </span>
                </button>
              )}
            </div>
          </div>

          {abuseError && (
            <p role="alert" className="text-xs text-red-400">
              {abuseError}
            </p>
          )}

          {abuseInfo && (
            <div className="space-y-2 rounded-lg border border-amber-500/30 bg-amber-950/20 p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-amber-300">
                    {km ? 'ទំនាក់ទំនងរាយការណ៍ស្របច្បាប់ (RDAP)' : 'Lawful ISP / CERT Abuse Contact (RDAP)'}
                  </span>
                  <p className="mt-0.5 font-mono text-[11px] text-slate-300">
                    {abuseInfo.networkName} ({abuseInfo.networkHandle})
                    {abuseInfo.cidr ? ` · ${abuseInfo.cidr}` : ''}
                    {abuseInfo.abuseEmails.length > 0 ? ` · ${abuseInfo.abuseEmails.join(', ')}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyReport}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-[#0E131B] px-2.5 py-1 text-[11px] font-medium text-amber-300 hover:bg-slate-800"
                >
                  {copiedReport ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedReport ? (km ? 'បានចម្លង' : 'Copied') : km ? 'ចម្លងរបាយការណ៍' : 'Copy Report'}</span>
                </button>
              </div>
              <pre className="max-h-36 overflow-auto rounded border border-slate-800 bg-[#0E131B] p-2.5 font-mono text-[10.5px] leading-relaxed text-slate-300">
                {abuseInfo.reportBody}
              </pre>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
