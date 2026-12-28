import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { auditTlsProfile } from './tlsAnalyzer';
import type { GovernanceControl, RoeEntry } from './governanceEngine';
import { computeGovernanceReadiness } from './governanceEngine';
import type { UnifiedScanEntry } from './realWorkspace';
import type {
  CollaborationNote,
  NetworkNode,
  ReportExportOptions,
  SqliAnalysisResult,
  ThreatEvent,
  VulnerabilityFinding,
} from './types';

export interface PdfReportPayload {
  options: ReportExportOptions;
  postureScore: number;
  threats: ThreatEvent[];
  vulnerabilities: VulnerabilityFinding[];
  nodes: NetworkNode[];
  sqliResult: SqliAnalysisResult | null;
  notes: CollaborationNote[];
  unifiedScans?: UnifiedScanEntry[];
  governanceControls?: GovernanceControl[];
  roeEntries?: RoeEntry[];
}

function pdfSafeText(input: string): string {
  // jsPDF built-in Helvetica only renders Latin-1 reliably; strip unsupported control chars cleanly
  return input.replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
}

export function generateSecurityPdfReport(payload: PdfReportPayload): string {
  const {
    options,
    postureScore,
    threats,
    vulnerabilities,
    nodes,
    sqliResult,
    notes,
    unifiedScans = [],
    governanceControls = [],
    roeEntries = [],
  } = payload;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const generatedDate = new Date().toISOString().slice(0, 10);

  // Header Banner
  doc.setFillColor(11, 17, 32);
  doc.rect(0, 0, pageWidth, 104, 'F');

  // Vector Hex-Orb Shield emblem in PDF header
  const cx = 56;
  const cy = 50;
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(2);
  doc.lines(
    [
      [13, 7.5],
      [0, 15],
      [-13, 7.5],
      [-13, -7.5],
      [0, -15],
      [13, -7.5],
    ],
    cx,
    cy - 15,
    [1, 1],
    'S'
  );
  doc.setDrawColor(56, 189, 248);
  doc.setLineWidth(2);
  doc.line(cx - 14, cy + 7, cx + 14, cy - 7);
  doc.setFillColor(248, 250, 252);
  doc.circle(cx, cy, 3.2, 'F');

  doc.setTextColor(56, 189, 248);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('CYBERVERSE SECURITY POSTURE & SOC REPORT', 84, 34);

  doc.setTextColor(248, 250, 252);
  doc.setFontSize(20);
  doc.text(options.title || 'Cyber Defense Assessment Report', 84, 60);

  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Organization: ${options.organization}  |  Prepared by: ${options.preparedBy}  |  Date: ${generatedDate}`,
    84,
    82
  );

  let y = 128;

  // Executive KPI Strip
  const openVulns = vulnerabilities.filter((v) => v.status !== 'remediated');
  const openThreats = threats.filter((t) => t.status !== 'resolved');
  const criticalCount =
    openVulns.filter((v) => v.severity === 'critical').length +
    openThreats.filter((t) => t.severity === 'critical').length;

  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(40, y, pageWidth - 80, 56, 4, 4, 'FD');

  const kpis = [
    { label: 'POSTURE SCORE', value: `${postureScore} / 100` },
    { label: 'OPEN INCIDENTS', value: String(openThreats.length) },
    { label: 'OPEN FINDINGS', value: String(openVulns.length) },
    { label: 'CRITICAL ITEMS', value: String(criticalCount) },
  ];

  const colW = (pageWidth - 80) / 4;
  kpis.forEach((kpi, i) => {
    const x = 52 + i * colW;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(kpi.label, x, y + 20);
    doc.setFontSize(15);
    doc.setTextColor(15, 23, 42);
    doc.text(kpi.value, x, y + 42);
  });

  y += 78;

  // Executive Summary
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('Executive Summary', 40, y);
  y += 16;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  const summaryLines = doc.splitTextToSize(
    options.executiveSummary ||
      'This report summarizes current SOC threat triage status, automated vulnerability posture findings, network port exposure audits, and SSL/TLS compliance across monitored enterprise assets.',
    pageWidth - 80
  );
  doc.text(summaryLines, 40, y);
  y += summaryLines.length * 14 + 16;

  const ensureSpace = (needed: number) => {
    if (y + needed > doc.internal.pageSize.getHeight() - 50) {
      doc.addPage();
      y = 48;
    }
  };

  // Section 1: Real-Time Threat Incidents
  if (options.includeThreats && threats.length > 0) {
    ensureSpace(120);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text('1. Threat Incidents & SOC Triage Queue', 40, y);
    y += 10;

    autoTable(doc, {
      startY: y,
      margin: { left: 40, right: 40 },
      head: [['ID', 'Severity', 'Category', 'Target Asset', 'Status', 'Assignee']],
      body: threats.slice(0, 15).map((t) => [
        t.id,
        t.severity.toUpperCase(),
        t.category,
        t.targetAsset,
        t.status,
        t.assignee,
      ]),
      styles: { fontSize: 8.5, cellPadding: 5 },
      headStyles: { fillColor: [15, 23, 42], textColor: [248, 250, 252] },
    });
    y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y) + 24;
  }

  // Section 2: Vulnerability Findings
  if (options.includeVulnerabilities && vulnerabilities.length > 0) {
    ensureSpace(120);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text('2. Vulnerability Findings & Remediation Plan', 40, y);
    y += 10;

    autoTable(doc, {
      startY: y,
      margin: { left: 40, right: 40 },
      head: [['Severity', 'CVSS', 'Asset', 'Finding', 'Remediation']],
      body: vulnerabilities.slice(0, 20).map((v) => [
        v.severity.toUpperCase(),
        v.cvss.toFixed(1),
        v.assetName,
        v.cve ? `${v.title} (${v.cve})` : v.title,
        v.remediation,
      ]),
      styles: { fontSize: 8, cellPadding: 5 },
      headStyles: { fillColor: [15, 23, 42], textColor: [248, 250, 252] },
      columnStyles: {
        3: { cellWidth: 150 },
        4: { cellWidth: 160 },
      },
    });
    y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y) + 24;
  }

  // Section 3: Network & Port Exposure
  if (options.includeNetwork && nodes.length > 0) {
    ensureSpace(120);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text('3. Network Topology & Port Exposure Summary', 40, y);
    y += 10;

    const portRows = nodes.flatMap((n) =>
      n.openPorts.map((p) => [
        n.hostname,
        n.zone,
        `${p.port}/${p.protocol}`,
        p.service,
        p.exposure,
        p.risk.toUpperCase(),
      ])
    );

    autoTable(doc, {
      startY: y,
      margin: { left: 40, right: 40 },
      head: [['Host', 'Zone', 'Port', 'Service', 'Exposure', 'Risk']],
      body: portRows,
      styles: { fontSize: 8.5, cellPadding: 5 },
      headStyles: { fillColor: [15, 23, 42], textColor: [248, 250, 252] },
    });
    y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y) + 24;
  }

  // Section 4: SSL/TLS Posture
  if (options.includeTls) {
    const tlsNodes = nodes.filter((n) => n.tlsProfile);
    if (tlsNodes.length > 0) {
      ensureSpace(120);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.text('4. SSL/TLS Configuration & Certificate Grades', 40, y);
      y += 10;

      autoTable(doc, {
        startY: y,
        margin: { left: 40, right: 40 },
        head: [['Host', 'Grade', 'Key', 'Protocols', 'Expiry (Days)', 'Issues']],
        body: tlsNodes.map((n) => {
          const audit = auditTlsProfile(n.tlsProfile!);
          return [
            n.hostname,
            `${audit.grade} (${audit.score})`,
            n.tlsProfile!.keyType,
            n.tlsProfile!.protocols.join(', '),
            String(n.tlsProfile!.expiresInDays),
            String(audit.issues.length),
          ];
        }),
        styles: { fontSize: 8.5, cellPadding: 5 },
        headStyles: { fillColor: [15, 23, 42], textColor: [248, 250, 252] },
      });
      y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y) + 24;
    }
  }

  // Section 5: SQLi Detection Summary
  if (options.includeSqli && sqliResult) {
    ensureSpace(100);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(
      `5. SQL Injection Detection Audit (${sqliResult.verdict} — Score ${sqliResult.riskScore}/100)`,
      40,
      y
    );
    y += 10;

    if (sqliResult.matches.length > 0) {
      autoTable(doc, {
        startY: y,
        margin: { left: 40, right: 40 },
        head: [['Rule', 'Severity', 'Line', 'Pattern', 'Remediation']],
        body: sqliResult.matches.slice(0, 12).map((m) => [
          `${m.ruleId} ${m.ruleName}`,
          m.severity.toUpperCase(),
          String(m.lineNumber),
          m.matchedText,
          m.remediation,
        ]),
        styles: { fontSize: 8, cellPadding: 5 },
        headStyles: { fillColor: [15, 23, 42], textColor: [248, 250, 252] },
      });
      y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y) + 24;
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(51, 65, 85);
      doc.text('No SQL injection patterns detected in the latest audited payload/query batch.', 40, y + 8);
      y += 28;
    }
  }

  // Section 6: Team Collaboration Notes
  if (options.includeNotes && notes.length > 0) {
    ensureSpace(100);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text('6. SOC Analyst Shift Handoff & Collaboration Log', 40, y);
    y += 10;

    autoTable(doc, {
      startY: y,
      margin: { left: 40, right: 40 },
      head: [['Analyst', 'Reference', 'Timestamp', 'Note']],
      body: notes.slice(0, 10).map((n) => [
        n.author,
        n.relatedRef,
        n.timestamp.slice(0, 16).replace('T', ' '),
        n.content,
      ]),
      styles: { fontSize: 8.5, cellPadding: 5 },
      headStyles: { fillColor: [15, 23, 42], textColor: [248, 250, 252] },
    });
    y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y) + 24;
  }

  // Section 7: Governance & Compliance Readiness
  if (governanceControls.length > 0) {
    ensureSpace(120);
    const readiness = computeGovernanceReadiness(governanceControls);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(
      `7. Governance & Compliance Matrix (${readiness.readinessPct}% Readiness)`,
      40,
      y
    );
    y += 10;

    autoTable(doc, {
      startY: y,
      margin: { left: 40, right: 40 },
      head: [['Framework', 'Code', 'Control', 'Status', 'Owner']],
      body: governanceControls.slice(0, 20).map((c) => [
        c.framework,
        c.code,
        pdfSafeText(c.title),
        c.status.replace('_', ' ').toUpperCase(),
        pdfSafeText(c.owner || 'Unassigned'),
      ]),
      styles: { fontSize: 8, cellPadding: 4.5 },
      headStyles: { fillColor: [15, 23, 42], textColor: [248, 250, 252] },
    });
    y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y) + 24;
  }

  // Section 8: Written Authorization / Rules of Engagement (RoE)
  if (roeEntries.length > 0) {
    ensureSpace(100);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text('8. Authorized Scope & Rules of Engagement (RoE)', 40, y);
    y += 10;

    autoTable(doc, {
      startY: y,
      margin: { left: 40, right: 40 },
      head: [['Scope', 'Authorized By', 'Valid Window', 'Allowed Tests', 'Status']],
      body: roeEntries.slice(0, 15).map((r) => [
        pdfSafeText(r.targetScope),
        pdfSafeText(r.authorizedBy),
        `${r.validFrom} to ${r.validUntil}`,
        pdfSafeText(r.allowedTests),
        r.status.toUpperCase(),
      ]),
      styles: { fontSize: 8, cellPadding: 4.5 },
      headStyles: { fillColor: [15, 23, 42], textColor: [248, 250, 252] },
    });
    y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y) + 24;
  }

  // Section 9: Recent Live Scan History
  if (unifiedScans.length > 0) {
    ensureSpace(100);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text('9. Recent Recorded Scan Activity', 40, y);
    y += 10;

    autoTable(doc, {
      startY: y,
      margin: { left: 40, right: 40 },
      head: [['Type', 'Target', 'Severity', 'Summary', 'Date']],
      body: unifiedScans.slice(0, 15).map((s) => [
        s.kind.toUpperCase(),
        pdfSafeText(s.target),
        s.severity.toUpperCase(),
        pdfSafeText(s.summary),
        s.createdAt.slice(0, 10),
      ]),
      styles: { fontSize: 8, cellPadding: 4.5 },
      headStyles: { fillColor: [15, 23, 42], textColor: [248, 250, 252] },
    });
  }

  const filename = `CyberVerse-Security-Report-${generatedDate}.pdf`;
  doc.save(filename);
  return filename;
}

export function generateSingleIncidentPdf(
  incident: ThreatEvent,
  checklist: Array<{ id: string; phase: string; labelEn: string }>,
  completedStepIds: string[],
  notes: CollaborationNote[]
): string {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const generatedDate = new Date().toISOString().slice(0, 10);

  doc.setFillColor(11, 17, 32);
  doc.rect(0, 0, pageWidth, 96, 'F');

  doc.setTextColor(56, 189, 248);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('CYBERVERSE INCIDENT RESPONSE BRIEF', 40, 32);

  doc.setTextColor(248, 250, 252);
  doc.setFontSize(17);
  const titleLines = doc.splitTextToSize(`${incident.id} — ${incident.title}`, pageWidth - 80);
  doc.text(titleLines.slice(0, 2), 40, 56);

  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    `Severity: ${incident.severity.toUpperCase()}  |  Status: ${incident.status.toUpperCase()}  |  Generated: ${generatedDate}`,
    40,
    82
  );

  let y = 122;

  autoTable(doc, {
    startY: y,
    margin: { left: 40, right: 40 },
    head: [['Field', 'Value']],
    body: [
      ['Incident ID', incident.id],
      ['Detected At', incident.timestamp.replace('T', ' ').slice(0, 19) + ' UTC'],
      ['Category', incident.category],
      ['Source IP', incident.sourceIp],
      ['Target Asset', incident.targetAsset],
      ['Detecting Sensor', incident.sensor],
      ['Assigned Analyst', incident.assignee],
      ['Matched Alert Rule', incident.matchedRuleId ?? 'Baseline Telemetry'],
    ],
    styles: { fontSize: 9, cellPadding: 5 },
    headStyles: { fillColor: [15, 23, 42], textColor: [248, 250, 252] },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 150 } },
  });

  y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y) + 22;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('Summary & Recommended Action', 40, y);
  y += 14;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const bodyLines = doc.splitTextToSize(
    `${incident.summary}\n\nRecommended Action: ${incident.recommendedAction}`,
    pageWidth - 80
  );
  doc.text(bodyLines, 40, y);
  y += bodyLines.length * 13 + 20;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('Incident Response Checklist', 40, y);
  y += 8;

  autoTable(doc, {
    startY: y,
    margin: { left: 40, right: 40 },
    head: [['Status', 'Phase', 'Response Step']],
    body: checklist.map((step) => [
      completedStepIds.includes(step.id) ? 'DONE' : 'PENDING',
      step.phase,
      step.labelEn,
    ]),
    styles: { fontSize: 9, cellPadding: 5 },
    headStyles: { fillColor: [15, 23, 42], textColor: [248, 250, 252] },
    columnStyles: { 0: { cellWidth: 70 }, 1: { cellWidth: 80 } },
  });

  const relatedNotes = notes.filter(
    (n) => n.relatedRef === incident.id || n.relatedRef === incident.targetAsset
  );
  if (relatedNotes.length > 0) {
    y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y) + 22;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('Analyst Notes', 40, y);
    y += 8;

    autoTable(doc, {
      startY: y,
      margin: { left: 40, right: 40 },
      head: [['Analyst', 'Timestamp', 'Note']],
      body: relatedNotes.map((n) => [
        n.author,
        n.timestamp.slice(0, 16).replace('T', ' '),
        n.content,
      ]),
      styles: { fontSize: 8.5, cellPadding: 5 },
      headStyles: { fillColor: [15, 23, 42], textColor: [248, 250, 252] },
    });
  }

  const filename = `CyberVerse-${incident.id}-${generatedDate}.pdf`;
  doc.save(filename);
  return filename;
}

export function generateMobileRepairPdf(
  devices: Array<{
    name: string;
    osFamily: string;
    osVersion: string;
    patchLagDays: number | null;
    batteryHealthPct: number | null;
    batteryCycles: number | null;
    storageUsedGb: number | null;
    storageTotalGb: number | null;
  }>,
  findings: Array<{
    deviceId: string;
    risk: string;
    appName: string;
    permission: string;
    status: string;
    remediation: string;
  }>,
  hardeningScores: Record<string, number>
): string {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const generatedDate = new Date().toISOString().slice(0, 10);

  doc.setFillColor(11, 17, 32);
  doc.rect(0, 0, pageWidth, 88, 'F');

  doc.setTextColor(56, 189, 248);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('CYBERVERSE MOBILE SHIELD & REPAIR REPORT', 40, 32);

  doc.setTextColor(248, 250, 252);
  doc.setFontSize(18);
  doc.text('Mobile Diagnostics & Repair Handoff', 40, 56);

  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Generated: ${generatedDate}  |  Devices Covered: ${devices.length}`, 40, 74);

  autoTable(doc, {
    startY: 112,
    margin: { left: 40, right: 40 },
    head: [['Device', 'OS / Version', 'Patch Lag', 'Battery', 'Storage', 'Hardening']],
    body: devices.map((d) => [
      d.name,
      `${d.osFamily.toUpperCase()} · ${d.osVersion}`,
      d.patchLagDays === null ? 'USB req.' : `${d.patchLagDays}d`,
      d.batteryHealthPct === null
        ? 'USB req.'
        : d.batteryCycles === null
          ? `${d.batteryHealthPct}%`
          : `${d.batteryHealthPct}% (${d.batteryCycles}c)`,
      d.storageTotalGb === null || d.storageUsedGb === null
        ? 'USB req.'
        : `${d.storageUsedGb}/${d.storageTotalGb} GB`,
      `${hardeningScores[d.osFamily] ?? 0}%`,
    ]),
    styles: { fontSize: 8.5, cellPadding: 5 },
    headStyles: { fillColor: [15, 23, 42], textColor: [248, 250, 252] },
  });

  const nextY =
    ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 180) + 22;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('Spyware, Profile & Permission Findings', 40, nextY);

  autoTable(doc, {
    startY: nextY + 8,
    margin: { left: 40, right: 40 },
    head: [['Risk', 'App / Profile', 'Permission / Issue', 'Status', 'Recommended Fix']],
    body: findings.map((f) => [
      f.risk.toUpperCase(),
      f.appName,
      f.permission,
      f.status,
      f.remediation,
    ]),
    styles: { fontSize: 8, cellPadding: 4.5 },
    headStyles: { fillColor: [15, 23, 42], textColor: [248, 250, 252] },
  });

  const filename = `CyberVerse-Mobile-Repair-${generatedDate}.pdf`;
  doc.save(filename);
  return filename;
}
