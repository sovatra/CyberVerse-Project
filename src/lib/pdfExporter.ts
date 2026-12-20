import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { auditTlsProfile } from './tlsAnalyzer';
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
}

export function generateSecurityPdfReport(payload: PdfReportPayload): string {
  const { options, postureScore, threats, vulnerabilities, nodes, sqliResult, notes } = payload;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const generatedDate = new Date().toISOString().slice(0, 10);

  // Header Banner
  doc.setFillColor(11, 17, 32);
  doc.rect(0, 0, pageWidth, 104, 'F');

  doc.setTextColor(56, 189, 248);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('SENTINELOPS SECURITY POSTURE & SOC REPORT', 40, 34);

  doc.setTextColor(248, 250, 252);
  doc.setFontSize(20);
  doc.text(options.title || 'Cyber Defense Assessment Report', 40, 60);

  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Organization: ${options.organization}  |  Prepared by: ${options.preparedBy}  |  Date: ${generatedDate}`,
    40,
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
  }

  const filename = `CyberVerse-Security-Report-${generatedDate}.pdf`;
  doc.save(filename);
  return filename;
}
