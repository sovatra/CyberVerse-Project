import React, { useState } from 'react';
import { Globe2, Loader2, MapPin, Plus, Search } from 'lucide-react';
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

  return (
    <section
      aria-label={km ? 'ស្វែងរកទីតាំង IP ផ្ទាល់' : 'Live Public IP GeoIP Lookup'}
      className="lg-glass rounded-2xl p-5"
      data-testid="live-geoip-lookup"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Globe2 className="h-4 w-4 text-sky-400" />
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
              className="lg-glass-button rounded-lg px-2 py-1 font-mono text-[10px] text-slate-300 hover:text-sky-300"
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
          className="lg-glass-input flex-1 rounded-xl px-3.5 py-2 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400/40"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:opacity-55"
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
        <div className="mt-4 rounded-xl border border-sky-500/25 bg-slate-950/40 p-4">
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
                PTR: <span className="text-sky-300">{result.reverseDns || 'No PTR record'}</span>
                {result.latitude !== null && result.longitude !== null
                  ? ` · (${result.latitude.toFixed(2)}, ${result.longitude.toFixed(2)})`
                  : ''}
              </p>
            </div>

            {onLogRealIpIncident && (
              <button
                type="button"
                onClick={() => {
                  onLogRealIpIncident(result);
                  setLoggedIp(result.ip);
                }}
                className="lg-glass-button inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-sky-300 hover:text-sky-200"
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
      )}
    </section>
  );
}
