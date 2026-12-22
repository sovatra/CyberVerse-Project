import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  ClipboardList,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import {
  listAbuseReports,
  listAdminAuditLogs,
  listModerationUsers,
  saveGlobalAppConfig,
  updateAbuseReportStatus,
  updateUserModerationStatus,
  type AbuseReportRecord,
  type AdminAuditLogRecord,
  type AppFeatureConfig,
  type ModerationUserRecord,
} from '../lib/adminSync';
import type { Language } from '../lib/types';

interface AdminDashboardViewProps {
  isAuthorized: boolean;
  lang: Language;
  actorUid: string;
  actorEmail: string;
  config: AppFeatureConfig;
  onConfigChange: (next: AppFeatureConfig) => void;
}

type AdminTab = 'users' | 'features' | 'reports' | 'audit';

export function AdminDashboardView({
  isAuthorized,
  lang,
  actorUid,
  actorEmail,
  config,
  onConfigChange,
}: AdminDashboardViewProps) {
  const isKm = lang === 'km';
  const [tab, setTab] = useState<AdminTab>('users');
  const [users, setUsers] = useState<ModerationUserRecord[]>([]);
  const [reports, setReports] = useState<AbuseReportRecord[]>([]);
  const [logs, setLogs] = useState<AdminAuditLogRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [draftConfig, setDraftConfig] = useState<AppFeatureConfig>(config);
  const [savingConfig, setSavingConfig] = useState(false);
  const [userSearch, setUserSearch] = useState('');

  // Suspension confirmation dialog
  const [pendingAction, setPendingAction] = useState<{
    user: ModerationUserRecord;
    nextStatus: 'active' | 'suspended';
  } | null>(null);
  const [actionReason, setActionReason] = useState('');

  useEffect(() => {
    setDraftConfig(config);
  }, [config]);

  const loadAll = async () => {
    if (!isAuthorized || !actorUid) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const [uList, rList, lList] = await Promise.all([
        listModerationUsers(),
        listAbuseReports(),
        listAdminAuditLogs(),
      ]);
      setUsers(uList);
      setReports(rList);
      setLogs(lList);
    } catch {
      setErrorMsg(
        isKm
          ? 'មិនអាចផ្ទុកទិន្នន័យ Admin បានទេ — សូមពិនិត្យថាអ្នកបាន Login ដោយគណនីម្ចាស់ដែលបានផ្ទៀងផ្ទាត់ Email។'
          : 'Could not load admin collections. Ensure you are signed in with the verified owner account.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthorized || !actorUid) return;
    void loadAll();
  }, [isAuthorized, actorUid]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.maskedEmail.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  if (!isAuthorized || !actorUid) {
    return null;
  }

  const suspendedCount = users.filter((u) => u.status === 'suspended').length;
  const openReportsCount = reports.filter((r) => r.status === 'open').length;

  const handleConfirmModeration = async () => {
    if (!pendingAction) return;
    setStatusMsg('');
    setErrorMsg('');
    try {
      const { user, nextStatus } = pendingAction;
      const reason =
        actionReason.trim() ||
        (nextStatus === 'suspended' ? 'Policy violation / abusive activity' : 'Restored by owner');
      const nextFlags = nextStatus === 'suspended' ? user.abuseFlags + 1 : user.abuseFlags;
      await updateUserModerationStatus(actorUid, user.uid, nextStatus, reason, nextFlags);
      setPendingAction(null);
      setActionReason('');
      setStatusMsg(
        nextStatus === 'suspended'
          ? isKm
            ? `បានផ្អាកអ្នកប្រើប្រាស់ ${user.displayName}`
            : `Suspended ${user.displayName}.`
          : isKm
            ? `បានបើកដំណើរការឡើងវិញ ${user.displayName}`
            : `Restored access for ${user.displayName}.`
      );
      await loadAll();
    } catch {
      setErrorMsg(
        isKm ? 'មិនអាចកែប្រែស្ថានភាពអ្នកប្រើប្រាស់បានទេ។' : 'Failed to update user status.'
      );
    }
  };

  const handleSaveConfig = async () => {
    setSavingConfig(true);
    setStatusMsg('');
    setErrorMsg('');
    try {
      await saveGlobalAppConfig(actorUid, draftConfig);
      onConfigChange(draftConfig);
      setStatusMsg(
        isKm ? 'បានរក្សាទុកការកំណត់មុខងារទាំងអស់។' : 'Global feature settings saved and applied.'
      );
      await loadAll();
    } catch {
      setErrorMsg(
        isKm ? 'មិនអាចរក្សាទុកការកំណត់បានទេ។' : 'Failed to save global configuration.'
      );
    } finally {
      setSavingConfig(false);
    }
  };

  const handleTriageReport = async (
    reportId: string,
    status: AbuseReportRecord['status']
  ) => {
    setStatusMsg('');
    setErrorMsg('');
    try {
      await updateAbuseReportStatus(actorUid, reportId, status);
      setStatusMsg(
        isKm ? `បានធ្វើបច្ចុប្បន្នភាពរបាយការណ៍ ${reportId}` : `Updated report ${reportId} to ${status}.`
      );
      await loadAll();
    } catch {
      setErrorMsg(isKm ? 'មិនអាចកែប្រែរបាយការណ៍បានទេ។' : 'Failed to update report status.');
    }
  };

  const featureRows: Array<{
    key: keyof Pick<
      AppFeatureConfig,
      | 'endpointShieldEnabled'
      | 'mobileRepairEnabled'
      | 'liveDomainAuditEnabled'
      | 'wifiRecoveryEnabled'
      | 'guestAccessEnabled'
      | 'maintenanceMode'
    >;
    labelEn: string;
    labelKm: string;
    descEn: string;
    descKm: string;
    danger?: boolean;
  }> = [
    {
      key: 'endpointShieldEnabled',
      labelEn: 'Endpoint Shield Module',
      labelKm: 'មុខងារការពារកុំព្យូទ័រ & មេរោគ',
      descEn: 'Allow users to open PC malware scanning, hardening, and repair lab tools.',
      descKm: 'អនុញ្ញាតឱ្យអ្នកប្រើប្រាស់បើកឧបករណ៍ស្កេនមេរោគ និងជួសជុលកុំព្យូទ័រ។',
    },
    {
      key: 'mobileRepairEnabled',
      labelEn: 'Mobile & iPad Repair Hub',
      labelKm: 'មជ្ឈមណ្ឌលជួសជុលទូរស័ព្ទ & iPad',
      descEn: 'Keep universal phone/tablet diagnostics, APK inspector, and repair guides active.',
      descKm: 'បើកដំណើរការឧបករណ៍ជួសជុលទូរស័ព្ទ iPhone/iPad/Android។',
    },
    {
      key: 'liveDomainAuditEnabled',
      labelEn: 'Live Domain / TLS Analyzer',
      labelKm: 'វិភាគ SSL / TLS & Domain ផ្ទាល់',
      descEn: 'Enable live HTTPS, DNS (SPF/DMARC/CAA), and security header checks.',
      descKm: 'អនុញ្ញាតឱ្យពិនិត្យវិញ្ញាបនបត្រ HTTPS និង DNS ផ្ទាល់។',
    },
    {
      key: 'wifiRecoveryEnabled',
      labelEn: 'Saved Wi-Fi Recovery Guides',
      labelKm: 'មគ្គុទ្ទេសក៍ស្វែងរក Wi-Fi ដែលបានរក្សាទុក',
      descEn: 'Show official OS commands for users to view their own saved Wi-Fi passwords.',
      descKm: 'បង្ហាញពាក្យបញ្ជា OS ផ្លូវការសម្រាប់មើល Wi-Fi របស់អ្នកប្រើខ្លួនឯង។',
    },
    {
      key: 'guestAccessEnabled',
      labelEn: 'Guest Preview Access',
      labelKm: 'អនុញ្ញាតភ្ញៀវចូលមើល (Guest)',
      descEn: 'Allow read-only guest exploration before requiring Google sign-in.',
      descKm: 'អនុញ្ញាតឱ្យភ្ញៀវចូលមើលមុខងារមូលដ្ឋានមុនពេល Login។',
    },
    {
      key: 'maintenanceMode',
      labelEn: 'Maintenance Mode Lock',
      labelKm: 'បិទថែទាំបណ្តោះអាសន្ន (Maintenance)',
      descEn: 'Blocks non-admin users with a maintenance screen while keeping Owner Admin open.',
      descKm: 'ផ្អាកអ្នកប្រើប្រាស់ទូទៅបណ្តោះអាសន្ន ខណៈម្ចាស់អែបនៅតែចូល Admin បាន។',
      danger: true,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Owner Header Banner */}
      <section className="rounded-2xl border border-emerald-800/60 bg-[#0F1B1D] p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/15">
              <ShieldCheck className="h-6 w-6 text-emerald-400" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-50">
                {isKm ? 'ផ្ទាំងគ្រប់គ្រងម្ចាស់ CyberVerse (Owner Admin)' : 'CyberVerse Owner Admin Console'}
              </h2>
              <p className="mt-0.5 text-xs text-emerald-200/80">
                {isKm
                  ? `ចូលដោយ ${actorEmail} — គោរពឯកជនភាព 100% (មិនបង្ហាញឯកសារផ្ទាល់ខ្លួន ឬពាក្យសម្ងាត់អ្នកប្រើឡើយ)`
                  : `Signed in as ${actorEmail} · Privacy-first moderation (zero access to private files, Wi-Fi passwords, or device contents).`}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void loadAll()}
            className="inline-flex items-center gap-1.5 rounded-md border border-emerald-700/60 bg-[#0B1120] px-3 py-2 text-xs font-medium text-emerald-200 hover:bg-emerald-950/50 disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{isKm ? 'ផ្ទុកឡើងវិញ' : 'Refresh'}</span>
          </button>
        </div>

        {/* Summary KPIs */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-slate-800/80 bg-[#0B1120] p-3">
            <p className="text-[11px] text-slate-400">{isKm ? 'អ្នកប្រើប្រាស់សរុប' : 'Tracked Users'}</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-50">
              {users.length}
            </p>
          </div>
          <div className="rounded-lg border border-slate-800/80 bg-[#0B1120] p-3">
            <p className="text-[11px] text-slate-400">{isKm ? 'គណនីត្រូវបានផ្អាក' : 'Suspended Accounts'}</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-red-400">
              {suspendedCount}
            </p>
          </div>
          <div className="rounded-lg border border-slate-800/80 bg-[#0B1120] p-3">
            <p className="text-[11px] text-slate-400">{isKm ? 'របាយការណ៍បំពានបើក' : 'Open Abuse Reports'}</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-amber-400">
              {openReportsCount}
            </p>
          </div>
          <div className="rounded-lg border border-slate-800/80 bg-[#0B1120] p-3">
            <p className="text-[11px] text-slate-400">{isKm ? 'ស្ថានភាពប្រព័ន្ធ' : 'System Mode'}</p>
            <p
              className={`mt-1.5 text-sm font-semibold ${
                config.maintenanceMode ? 'text-amber-400' : 'text-emerald-400'
              }`}
            >
              {config.maintenanceMode
                ? isKm
                  ? 'កំពុងថែទាំ'
                  : 'Maintenance'
                : isKm
                  ? 'ដំណើរការធម្មតា'
                  : 'Operational'}
            </p>
          </div>
        </div>
      </section>

      {errorMsg && (
        <div role="alert" className="flex items-center gap-2 rounded-lg border border-red-800/70 bg-red-950/30 px-4 py-3 text-xs text-red-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}
      {statusMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-800/70 bg-emerald-950/30 px-4 py-3 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Admin sections"
        className="flex flex-wrap gap-1 rounded-lg border border-slate-800/90 bg-[#0E1626] p-1"
      >
        {(
          [
            { id: 'users', labelEn: 'Users & Access', labelKm: 'អ្នកប្រើ & ការផ្អាក', icon: Users },
            { id: 'features', labelEn: 'Feature Controls', labelKm: 'បើក/បិទមុខងារ', icon: SlidersHorizontal },
            { id: 'reports', labelEn: `Abuse Reports (${openReportsCount})`, labelKm: `របាយការណ៍ (${openReportsCount})`, icon: AlertTriangle },
            { id: 'audit', labelEn: 'Audit Log', labelKm: 'កំណត់ត្រា Admin', icon: ClipboardList },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                active ? 'bg-slate-800 text-slate-50' : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5 text-emerald-400" />
              <span>{isKm ? item.labelKm : item.labelEn}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Privacy-Respecting Users & Ban/Restore */}
      {tab === 'users' && (
        <section className="rounded-xl border border-slate-800/90 bg-[#111827] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-100">
                {isKm ? 'គ្រប់គ្រងសិទ្ធិអ្នកប្រើប្រាស់' : 'Privacy-Respecting User Access Registry'}
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                {isKm
                  ? 'បង្ហាញតែឈ្មោះ អ៊ីមែលបិទបាំង តួនាទី និងស្ថានភាពគណនីប៉ុណ្ណោះ។'
                  : 'Shows only display name, masked email, role, abuse flag count, and active/suspended state.'}
              </p>
            </div>
            <input
              type="search"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder={isKm ? 'ស្វែងរកអ្នកប្រើ...' : 'Filter users…'}
              className="w-full max-w-xs rounded-md border border-slate-700 bg-[#0B1120] px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {filteredUsers.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-400">
              {isKm ? 'មិនទាន់មានអ្នកប្រើប្រាស់ដែលបានចុះឈ្មោះនៅឡើយទេ។' : 'No user moderation records yet.'}
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="px-3 py-2.5">{isKm ? 'អ្នកប្រើ' : 'User'}</th>
                    <th className="px-3 py-2.5">{isKm ? 'អ៊ីមែល (បិទបាំង)' : 'Masked Email'}</th>
                    <th className="px-3 py-2.5">{isKm ? 'តួនាទី' : 'Role'}</th>
                    <th className="px-3 py-2.5">{isKm ? 'ស្ថានភាព' : 'Status'}</th>
                    <th className="px-3 py-2.5">{isKm ? 'ទង់បំពាន' : 'Flags'}</th>
                    <th className="px-3 py-2.5 text-right">{isKm ? 'សកម្មភាព' : 'Action'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {filteredUsers.map((u) => {
                    const isSelf = u.uid === actorUid;
                    return (
                      <tr key={u.uid} className="hover:bg-slate-800/30">
                        <td className="px-3 py-3">
                          <p className="font-semibold text-slate-100">{u.displayName}</p>
                          {u.reason && (
                            <p className="mt-0.5 text-[11px] text-amber-300">{u.reason}</p>
                          )}
                        </td>
                        <td className="px-3 py-3 font-mono text-slate-300">{u.maskedEmail}</td>
                        <td className="px-3 py-3 text-slate-300">{u.role}</td>
                        <td className="px-3 py-3">
                          <span
                            className={`font-semibold uppercase ${
                              u.status === 'suspended' ? 'text-red-400' : 'text-emerald-400'
                            }`}
                          >
                            {u.status}
                          </span>
                        </td>
                        <td className="px-3 py-3 font-mono tabular-nums text-slate-300">
                          {u.abuseFlags}
                        </td>
                        <td className="px-3 py-3 text-right whitespace-nowrap">
                          {isSelf ? (
                            <span className="text-[11px] text-slate-500">
                              {isKm ? 'គណនីម្ចាស់' : 'Owner'}
                            </span>
                          ) : u.status === 'active' ? (
                            <button
                              type="button"
                              onClick={() => {
                                setActionReason('');
                                setPendingAction({ user: u, nextStatus: 'suspended' });
                              }}
                              className="inline-flex items-center gap-1 rounded-md border border-red-800/70 bg-red-950/30 px-2.5 py-1.5 text-xs font-medium text-red-200 hover:bg-red-900/50"
                            >
                              <Ban className="h-3.5 w-3.5" />
                              <span>{isKm ? 'ផ្អាកគណនី' : 'Suspend'}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setActionReason('');
                                setPendingAction({ user: u, nextStatus: 'active' });
                              }}
                              className="inline-flex items-center gap-1 rounded-md border border-emerald-700/70 bg-emerald-950/30 px-2.5 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-900/50"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>{isKm ? 'បើកឡើងវិញ' : 'Restore'}</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 2: Global Feature Toggles & Maintenance Mode */}
      {tab === 'features' && (
        <section className="rounded-xl border border-slate-800/90 bg-[#111827] p-5 space-y-4">
          <div className="divide-y divide-slate-800/70">
            {featureRows.map((row) => {
              const checked = draftConfig[row.key];
              return (
                <div
                  key={row.key}
                  className="flex flex-col gap-3 py-3.5 first:pt-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p
                      className={`text-sm font-semibold ${
                        row.danger ? 'text-amber-300' : 'text-slate-100'
                      }`}
                    >
                      {isKm ? row.labelKm : row.labelEn}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {isKm ? row.descKm : row.descEn}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    onClick={() =>
                      setDraftConfig((prev) => ({ ...prev, [row.key]: !prev[row.key] }))
                    }
                    className={`shrink-0 rounded-md border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      checked
                        ? row.danger
                          ? 'border-amber-600/80 bg-amber-950/50 text-amber-200'
                          : 'border-emerald-700/80 bg-emerald-950/40 text-emerald-200'
                        : 'border-slate-700 bg-[#0B1120] text-slate-400'
                    }`}
                  >
                    {checked ? (isKm ? 'បើក (ON)' : 'Enabled') : isKm ? 'បិទ (OFF)' : 'Disabled'}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="border-t border-slate-800/80 pt-4">
            <label
              htmlFor="admin-maintenance-msg"
              className="block text-xs font-medium text-slate-300"
            >
              {isKm ? 'សារបង្ហាញពេលថែទាំប្រព័ន្ធ' : 'Maintenance Notice Message'}
            </label>
            <textarea
              id="admin-maintenance-msg"
              rows={2}
              maxLength={400}
              value={draftConfig.maintenanceMessage}
              onChange={(e) =>
                setDraftConfig((prev) => ({ ...prev, maintenanceMessage: e.target.value }))
              }
              className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#0B1120] px-3 py-2 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={savingConfig}
              onClick={() => void handleSaveConfig()}
              className="inline-flex items-center gap-2 rounded-md bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{savingConfig ? (isKm ? 'កំពុងរក្សាទុក...' : 'Saving…') : isKm ? 'រក្សាទុកការកំណត់' : 'Save Feature Controls'}</span>
            </button>
          </div>
        </section>
      )}

      {/* TAB 3: Abuse Reports Triage */}
      {tab === 'reports' && (
        <section className="rounded-xl border border-slate-800/90 bg-[#111827] p-5">
          {reports.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-400">
              {isKm ? 'មិនមានរបាយការណ៍បំពានទេ។' : 'No abuse or security violation reports submitted.'}
            </p>
          ) : (
            <div className="divide-y divide-slate-800/70">
              {reports.map((rep) => (
                <div
                  key={rep.id}
                  className="flex flex-col gap-3 py-3.5 first:pt-0 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-amber-300">{rep.category}</span>
                      <span className="text-slate-600">·</span>
                      <span className="uppercase text-slate-300">{rep.status}</span>
                      {rep.targetUid && (
                        <>
                          <span className="text-slate-600">·</span>
                          <span className="font-mono text-slate-400">Target: {rep.targetUid.slice(0, 12)}</span>
                        </>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-200">{rep.summary}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleTriageReport(rep.id, 'resolved')}
                      className="rounded-md border border-emerald-700/70 bg-emerald-950/30 px-2.5 py-1 text-xs font-medium text-emerald-200 hover:bg-emerald-900/50"
                    >
                      {isKm ? 'ដោះស្រាយ' : 'Resolve'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleTriageReport(rep.id, 'dismissed')}
                      className="rounded-md border border-slate-700 bg-[#0B1120] px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800"
                    >
                      {isKm ? 'បិទចោល' : 'Dismiss'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: Immutable Audit Log */}
      {tab === 'audit' && (
        <section className="rounded-xl border border-slate-800/90 bg-[#111827] p-5">
          {logs.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-400">
              {isKm ? 'មិនទាន់មានសកម្មភាព Admin ទេ។' : 'No admin audit actions recorded yet.'}
            </p>
          ) : (
            <div className="divide-y divide-slate-800/70">
              {logs.map((log) => (
                <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                  <div>
                    <span className="font-mono font-semibold text-emerald-400">{log.action}</span>
                    <span className="mx-2 text-slate-600">·</span>
                    <span className="font-mono text-slate-300">{log.target}</span>
                    {log.detail && <p className="mt-0.5 text-[11px] text-slate-400">{log.detail}</p>}
                  </div>
                  <span className="font-mono text-[11px] text-slate-500">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Suspend / Restore Confirmation Modal */}
      {pendingAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-700 bg-[#0E1626] p-5 shadow-2xl">
            <h3 className="font-display text-base font-semibold text-slate-50">
              {pendingAction.nextStatus === 'suspended'
                ? isKm
                  ? `ផ្អាកគណនី ${pendingAction.user.displayName}?`
                  : `Suspend ${pendingAction.user.displayName}?`
                : isKm
                  ? `បើកគណនីឡើងវិញ ${pendingAction.user.displayName}?`
                  : `Restore ${pendingAction.user.displayName}?`}
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              {pendingAction.nextStatus === 'suspended'
                ? isKm
                  ? 'អ្នកប្រើនេះនឹងមិនអាចប្រើប្រាស់ CyberVerse បានទេរហូតដល់អ្នកបើកឡើងវិញ។'
                  : 'This user will be blocked from accessing CyberVerse until restored.'
                : isKm
                  ? 'អ្នកប្រើនេះនឹងអាចប្រើប្រាស់អែបបានធម្មតាឡើងវិញ។'
                  : 'This user will regain normal access to CyberVerse.'}
            </p>
            <label className="mt-4 block text-xs text-slate-300">
              {isKm ? 'មូលហេតុ (Audit Reason)' : 'Reason (logged to audit trail)'}
            </label>
            <input
              type="text"
              maxLength={300}
              value={actionReason}
              onChange={(e) => setActionReason(e.target.value)}
              placeholder={
                pendingAction.nextStatus === 'suspended'
                  ? 'e.g. Repeated abuse / automated scraping'
                  : 'e.g. Issue resolved'
              }
              className="mt-1 w-full rounded-md border border-slate-700 bg-[#0B1120] px-3 py-2 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="rounded-md border border-slate-700 bg-[#0B1120] px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                {isKm ? 'បោះបង់' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmModeration()}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold text-slate-950 ${
                  pendingAction.nextStatus === 'suspended'
                    ? 'bg-red-500 hover:bg-red-400'
                    : 'bg-emerald-500 hover:bg-emerald-400'
                }`}
              >
                {pendingAction.nextStatus === 'suspended'
                  ? isKm
                    ? 'បញ្ជាក់ផ្អាក'
                    : 'Confirm Suspend'
                  : isKm
                    ? 'បញ្ជាក់បើកឡើងវិញ'
                    : 'Confirm Restore'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
