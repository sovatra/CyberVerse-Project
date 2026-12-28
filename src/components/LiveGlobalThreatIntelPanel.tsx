import { ExternalLink, Newspaper, RefreshCw, ShieldAlert } from 'lucide-react';
import type { LiveThreatIntelPayload } from '../lib/threatIntelLive';
import type { Language } from '../lib/types';

interface LiveGlobalThreatIntelPanelProps {
  data: LiveThreatIntelPayload | null;
  loading: boolean;
  error: string;
  onRefresh: () => void;
  lang: Language;
}

export function LiveGlobalThreatIntelPanel({
  data,
  loading,
  error,
  onRefresh,
  lang,
}: LiveGlobalThreatIntelPanelProps) {
  const km = lang === 'km';

  return (
    <section
      aria-label={km ? 'ព័ត៌មានគំរាមកំហែងសកល & CISA KEV ផ្ទាល់' : 'Live Global Threat News & CISA KEV'}
      data-testid="live-global-threat-intel"
      className="rounded-xl border border-slate-800 bg-[#0E131B] p-5 space-y-5"
    >
      <div className="flex flex-col gap-3 border-b border-slate-800/80 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Newspaper className="h-4 w-4 text-sky-400" />
            <h2 className="font-display text-base font-semibold text-slate-100">
              {km
                ? 'ព័ត៌មានសន្តិសុខសកល & CISA KEV ផ្ទាល់ (ប្រភពសាធារណៈស្របច្បាប់)'
                : 'Global Threat Intelligence & Security News (Legal Public Feeds)'}
            </h2>
            {data?.cached && (
              <span className="font-mono text-[10px] uppercase text-slate-400">
                10m cache
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            {km
              ? 'ទាញយកដោយផ្ទាល់ពីប្រភពផ្លូវការឥតគិតថ្លៃ៖ CISA Known Exploited Vulnerabilities, abuse.ch Feodo Tracker, SANS ISC DShield និង The Hacker News។'
              : 'Live defensive telemetry aggregated from official public sources: CISA KEV, abuse.ch Feodo Tracker, SANS ISC DShield, and The Hacker News.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 bg-[#090C12] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
        >
          <RefreshCw className={`h-3.5 w-3.5 text-cyan-400 ${loading ? 'animate-spin' : ''}`} />
          <span>{km ? 'ធ្វើបច្ចុប្បន្នភាព' : 'Refresh Live Feeds'}</span>
        </button>
      </div>

      {/* Source attribution strip */}
      {data && (
        <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-slate-400">
          {data.sources.map((src) => (
            <a
              key={src.id}
              href={src.attributionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#090C12] px-2.5 py-1 hover:border-cyan-500/40 hover:text-slate-200"
            >
              <span
                className={`font-mono text-[10px] font-semibold uppercase ${
                  src.status === 'ok'
                    ? 'text-emerald-400'
                    : src.status === 'degraded'
                      ? 'text-amber-300'
                      : 'text-slate-500'
                }`}
              >
                {src.status === 'ok' ? 'OK' : src.status === 'degraded' ? 'WARN' : 'IDLE'}
              </span>
              <span className="font-medium text-slate-200">{src.name}</span>
              <span className="font-mono text-slate-400 tabular-nums">({src.count})</span>
            </a>
          ))}
          <span className="ml-auto font-mono text-[10px] text-slate-500 tabular-nums">
            {km ? 'ទាញយកនៅ' : 'Updated'}: {new Date(data.fetchedAt).toLocaleTimeString()}
          </span>
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs text-amber-300">
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* CISA KEV Actively Exploited Vulnerabilities */}
        <div className="xl:col-span-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-300">
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>
                {km
                  ? `CISA KEV — ចំណុចខ្សោយកំពុងត្រូវគេកេងប្រវ័ញ្ច (${data?.kevTotalCount ?? 0})`
                  : `CISA KEV — Actively Exploited CVEs (${data?.kevTotalCount ?? 0})`}
              </span>
            </h3>
          </div>

          {!data || data.cisaKev.length === 0 ? (
            <p className="rounded-lg border border-slate-800 bg-[#090C12] p-4 text-xs text-slate-400">
              {loading
                ? km
                  ? 'កំពុងទាញយក CISA KEV...'
                  : 'Loading CISA KEV catalog...'
                : km
                  ? 'មិនមានទិន្នន័យ CISA KEV នៅពេលនេះទេ។'
                  : 'No CISA KEV records available right now.'}
            </p>
          ) : (
            <div className="max-h-96 divide-y divide-slate-800/70 overflow-y-auto rounded-lg border border-slate-800 bg-[#090C12]">
              {data.cisaKev.map((item) => (
                <article key={item.cveID} className="p-3.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-amber-300">{item.cveID}</span>
                    <div className="flex items-center gap-2 font-mono text-[10px] text-slate-400">
                      {item.knownRansomwareCampaignUse === 'Known' && (
                        <span className="font-semibold text-red-400">RANSOMWARE</span>
                      )}
                      <span>{item.dateAdded}</span>
                    </div>
                  </div>
                  <p className="mt-1 font-medium text-slate-100">
                    {item.vendorProject} {item.product} — {item.vulnerabilityName}
                  </p>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-400">
                    {item.shortDescription}
                  </p>
                  <p className="mt-1 text-[11px] text-emerald-300/90">
                    {km ? 'វិធានការ៖' : 'Action:'} {item.requiredAction}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Live Global Cybersecurity News & Threat Diaries */}
        <div className="xl:col-span-6 space-y-3">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-sky-300">
            <Newspaper className="h-3.5 w-3.5" />
            <span>{km ? 'ព័ត៌មានសន្តិសុខសកលថ្មីៗ' : 'Latest Global Threat News & Advisories'}</span>
          </h3>

          {!data || data.news.length === 0 ? (
            <p className="rounded-lg border border-slate-800 bg-[#090C12] p-4 text-xs text-slate-400">
              {loading
                ? km
                  ? 'កំពុងទាញយកព័ត៌មានសន្តិសុខ...'
                  : 'Loading live cybersecurity news...'
                : km
                  ? 'មិនមានព័ត៌មានផ្ទាល់នៅពេលនេះទេ។'
                  : 'No live news headlines available right now.'}
            </p>
          ) : (
            <div className="max-h-96 divide-y divide-slate-800/70 overflow-y-auto rounded-lg border border-slate-800 bg-[#090C12]">
              {data.news.map((story) => (
                <article key={story.id} className="p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                    <span
                      className={`font-semibold uppercase ${
                        story.category === 'advisory' ? 'text-amber-300' : 'text-sky-400'
                      }`}
                    >
                      {story.source}
                    </span>
                    <span className="font-mono tabular-nums">
                      {story.publishedAt.slice(0, 10)}
                    </span>
                  </div>
                  <a
                    href={story.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-start gap-1.5 font-medium text-slate-100 hover:text-sky-300"
                  >
                    <span>{story.title}</span>
                    <ExternalLink className="mt-0.5 h-3 w-3 shrink-0 text-slate-500" />
                  </a>
                  {story.summary && (
                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-400">
                      {story.summary}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
