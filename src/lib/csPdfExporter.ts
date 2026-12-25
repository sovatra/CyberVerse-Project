import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  CS_CAREER_PATHS,
  CS_COURSES,
  CS_TOOLS_CATALOG,
  type CsCareerPath,
} from './csCareerData';
import type { Language } from './types';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getCourseLabel(id: string, lang: Language): string {
  const c = CS_COURSES.find((item) => item.id === id);
  if (!c) return id;
  return lang === 'km' ? `${c.labelKm} (${c.shortEn})` : c.labelEn;
}

/**
 * Generates an instant downloadable multi-page English Vector PDF via jsPDF.
 * For Khmer script (which requires HarfBuzz/OpenType shaping unavailable in built-in jsPDF Helvetica),
 * use `buildCsCareerGuidePrintHtml` + `printHtmlAsPdfViaIframe` for crisp shaped Khmer PDF output.
 */
export function downloadCsCareerGuideVectorPdf(
  studentName = 'Computer Science Student',
  completedSkillIds: string[] = []
): string {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const today = new Date().toISOString().slice(0, 10);
  const doneSet = new Set(completedSkillIds);

  // Cover Page
  doc.setFillColor(9, 12, 18);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  doc.setDrawColor(16, 185, 129);
  doc.setLineWidth(2);
  doc.line(48, 86, 148, 86);

  doc.setTextColor(16, 185, 129);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('CYBERVERSE ACADEMY  |  COMPUTER SCIENCE EDITION', 48, 114);

  doc.setTextColor(248, 250, 252);
  doc.setFontSize(28);
  const titleLines = doc.splitTextToSize(
    'Computer Science Career & Engineering Toolkit Guide',
    pageWidth - 96
  );
  doc.text(titleLines, 48, 162);

  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  const subLines = doc.splitTextToSize(
    'Complete roadmap connecting university Computer Science courses to 12 real-world technology careers, daily responsibilities, technical interview topics, portfolio projects, market salary estimates, and 9 working interactive engineering tools.',
    pageWidth - 96
  );
  doc.text(subLines, 48, 240);

  // Cover summary grid
  doc.setFillColor(14, 19, 27);
  doc.setDrawColor(30, 41, 59);
  doc.roundedRect(48, 340, pageWidth - 96, 120, 8, 8, 'FD');

  const coverStats = [
    { k: 'CAREER TRACKS', v: String(CS_CAREER_PATHS.length) },
    { k: 'CS CORE COURSES', v: String(CS_COURSES.length) },
    { k: 'LIVE CS TOOLS', v: String(CS_TOOLS_CATALOG.length) },
    { k: 'CHECKED SKILLS', v: String(completedSkillIds.length) },
  ];
  const cw = (pageWidth - 96) / 4;
  coverStats.forEach((st, idx) => {
    const sx = 64 + idx * cw;
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(st.k, sx, 382);
    doc.setTextColor(16, 185, 129);
    doc.setFontSize(24);
    doc.text(st.v, sx, 418);
  });

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Prepared for: ${studentName}`, 48, pageHeight - 96);
  doc.text(`Generated: ${today}  |  CyberVerse Platform`, 48, pageHeight - 78);
  doc.setTextColor(100, 116, 139);
  doc.setFontSize(8.5);
  doc.text(
    'Note: Salary bands are market reference estimates (Cambodia/SEA local vs. global remote) and vary by experience and employer.',
    48,
    pageHeight - 54
  );

  // Page 2: Career Directory & Course-to-Job Matrix
  doc.addPage();
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('1. All 12 Computer Science Career Paths — At a Glance', 40, 48);

  autoTable(doc, {
    startY: 64,
    margin: { left: 40, right: 40 },
    head: [['#', 'Career Role', 'Demand', 'Local Est. (USD/mo)', 'Remote Est. (USD/mo)', 'Core Courses']],
    body: CS_CAREER_PATHS.map((c) => [
      c.order,
      c.titleEn,
      c.demandLevel,
      c.salaryLocalUsd,
      c.salaryRemoteUsd,
      c.courseIds.map((id) => CS_COURSES.find((x) => x.id === id)?.shortEn ?? id).join(', '),
    ]),
    styles: { fontSize: 7.8, cellPadding: 4.5, valign: 'top' },
    headStyles: { fillColor: [9, 12, 18], textColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 22 },
      1: { cellWidth: 145 },
      2: { cellWidth: 52 },
      3: { cellWidth: 80 },
      4: { cellWidth: 84 },
    },
  });

  let y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 300) + 26;
  if (y > pageHeight - 180) {
    doc.addPage();
    y = 48;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text('2. Included Interactive CS Engineering Tools', 40, y);

  autoTable(doc, {
    startY: y + 12,
    margin: { left: 40, right: 40 },
    head: [['Tool', 'Primary Users', 'Real Capabilities']],
    body: CS_TOOLS_CATALOG.map((t) => [t.titleEn, t.usedByRolesEn, t.descEn]),
    styles: { fontSize: 8, cellPadding: 5, valign: 'top' },
    headStyles: { fillColor: [15, 23, 42], textColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 135, fontStyle: 'bold' },
      1: { cellWidth: 140 },
    },
  });

  // Detailed Career Pages (2 careers per page flow cleanly)
  CS_CAREER_PATHS.forEach((career: CsCareerPath) => {
    doc.addPage();
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageWidth, 82, 'F');
    doc.setTextColor(16, 185, 129);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(`CAREER TRACK ${career.order} OF ${CS_CAREER_PATHS.length}  |  DEMAND: ${career.demandLevel.toUpperCase()}`, 40, 28);
    doc.setTextColor(248, 250, 252);
    doc.setFontSize(16.5);
    doc.text(doc.splitTextToSize(career.titleEn, pageWidth - 80)[0], 40, 52);
    doc.setTextColor(148, 163, 184);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(`Local Est: ${career.salaryLocalUsd}   |   Global Remote Est: ${career.salaryRemoteUsd}`, 40, 70);

    let cy = 104;
    doc.setTextColor(51, 65, 85);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    const sumLines = doc.splitTextToSize(career.summaryEn, pageWidth - 80);
    doc.text(sumLines, 40, cy);
    cy += sumLines.length * 13 + 10;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text('Growth Ladder', 40, cy);
    cy += 13;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(14, 116, 144);
    doc.text(career.growthPathEn.join('  ->  '), 40, cy);
    cy += 18;

    autoTable(doc, {
      startY: cy,
      margin: { left: 40, right: 40 },
      head: [['Daily Real-World Responsibilities', 'University Courses & Why They Matter']],
      body: [
        [
          career.responsibilitiesEn.map((r) => `- ${r}`).join('\n'),
          career.courseRelevanceEn.map((r) => `- ${r}`).join('\n') +
            `\n\nMapped Subjects:\n${career.courseIds.map((id) => getCourseLabel(id, 'en')).join(', ')}`,
        ],
      ],
      styles: { fontSize: 8.2, cellPadding: 6, valign: 'top' },
      headStyles: { fillColor: [15, 23, 42], textColor: [248, 250, 252] },
    });
    cy = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? cy) + 14;

    autoTable(doc, {
      startY: cy,
      margin: { left: 40, right: 40 },
      head: [['Languages & Core Stack', 'Interview Topics']],
      body: [
        [
          `Languages:\n${career.languages.join(', ')}\n\nTools & Frameworks:\n${career.frameworksAndTools.join(', ')}`,
          career.interviewTopicsEn.map((r) => `- ${r}`).join('\n'),
        ],
      ],
      styles: { fontSize: 8.2, cellPadding: 6, valign: 'top' },
      headStyles: { fillColor: [30, 41, 59], textColor: [248, 250, 252] },
    });
    cy = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? cy) + 14;

    autoTable(doc, {
      startY: cy,
      margin: { left: 40, right: 40 },
      head: [['Recommended Portfolio Projects', 'Student Readiness Checklist']],
      body: [
        [
          career.portfolioProjectsEn.map((p, i) => `${i + 1}. ${p}`).join('\n'),
          career.skills
            .map((s) => `[${doneSet.has(s.id) ? 'X' : ' '}] ${s.labelEn}`)
            .join('\n'),
        ],
      ],
      styles: { fontSize: 8.2, cellPadding: 6, valign: 'top' },
      headStyles: { fillColor: [6, 95, 70], textColor: [248, 250, 252] },
    });
  });

  // Add page numbers
  const totalPages = doc.getNumberOfPages();
  for (let p = 2; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `CyberVerse Computer Science Career Guide  |  Page ${p} of ${totalPages}`,
      40,
      pageHeight - 24
    );
  }

  const filename = `CyberVerse-CS-Career-Guide-${today}.pdf`;
  doc.save(filename);
  return filename;
}

/**
 * Builds a complete, beautifully formatted A4 print HTML handbook supporting
 * full HarfBuzz-shaped Khmer (Kantumruy Pro / Noto Sans Khmer) + English bilingual layout.
 */
export function buildCsCareerGuidePrintHtml(
  lang: Language,
  studentName = 'Computer Science Student',
  completedSkillIds: string[] = []
): string {
  const km = lang === 'km';
  const today = new Date().toISOString().slice(0, 10);
  const doneSet = new Set(completedSkillIds);

  const summaryRows = CS_CAREER_PATHS.map((c) => `
    <tr>
      <td class="mono">${escapeHtml(c.order)}</td>
      <td><strong>${escapeHtml(km ? c.titleKm : c.titleEn)}</strong><div class="muted small">${escapeHtml(km ? c.titleEn : c.taglineEn)}</div></td>
      <td>${escapeHtml(km ? c.demandLevelKm : c.demandLevel)}</td>
      <td class="mono">${escapeHtml(c.salaryLocalUsd)}</td>
      <td class="mono">${escapeHtml(c.salaryRemoteUsd)}</td>
      <td class="small">${escapeHtml(c.courseIds.map((id) => CS_COURSES.find((x) => x.id === id)?.shortEn ?? id).join(', '))}</td>
    </tr>
  `).join('');

  const toolsRows = CS_TOOLS_CATALOG.map((t, idx) => `
    <tr>
      <td class="mono">${String(idx + 1).padStart(2, '0')}</td>
      <td><strong>${escapeHtml(km ? t.titleKm : t.titleEn)}</strong><div class="muted small">${escapeHtml(km ? t.titleEn : t.shortEn)}</div></td>
      <td class="small">${escapeHtml(km ? t.usedByRolesKm : t.usedByRolesEn)}</td>
      <td class="small">${escapeHtml(km ? t.descKm : t.descEn)}</td>
    </tr>
  `).join('');

  const careerSections = CS_CAREER_PATHS.map((c) => `
    <section class="career-page">
      <div class="career-banner">
        <div class="kicker">${km ? `វិថីការងារទី ${c.order} នៃ ${CS_CAREER_PATHS.length}` : `CAREER TRACK ${c.order} OF ${CS_CAREER_PATHS.length}`} &middot; ${escapeHtml(km ? c.demandLevelKm : c.demandLevel)}</div>
        <h2>${escapeHtml(km ? c.titleKm : c.titleEn)}</h2>
        ${km ? `<div class="sub-en">${escapeHtml(c.titleEn)}</div>` : ''}
        <div class="meta-line">${km ? 'ប្រាក់ខែប៉ាន់ស្មានក្នុងស្រុក' : 'Local Est'}: ${escapeHtml(c.salaryLocalUsd)} &nbsp;|&nbsp; ${km ? 'ការងារពីចម្ងាយ' : 'Global Remote Est'}: ${escapeHtml(c.salaryRemoteUsd)}</div>
      </div>

      <p class="lead">${escapeHtml(km ? c.summaryKm : c.summaryEn)}</p>
      <div class="ladder"><strong>${km ? 'ដំណាក់កាលរីកចម្រើន' : 'Growth Ladder'}:</strong> ${escapeHtml((km ? c.growthPathKm : c.growthPathEn).join('  →  '))}</div>

      <div class="grid-2">
        <div class="box">
          <h3>${km ? 'ភារកិច្ចការងារប្រចាំថ្ងៃ' : 'Daily Responsibilities'}</h3>
          <ul>${(km ? c.responsibilitiesKm : c.responsibilitiesEn).map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul>
        </div>
        <div class="box">
          <h3>${km ? 'មុខវិជ្ជាសាកលវិទ្យាល័យពាក់ព័ន្ធ' : 'University Courses & Relevance'}</h3>
          <ul>${(km ? c.courseRelevanceKm : c.courseRelevanceEn).map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul>
          <p class="small muted"><strong>${km ? 'មុខវិជ្ជាសំខាន់' : 'Key Courses'}:</strong> ${escapeHtml(c.courseIds.map((id) => getCourseLabel(id, lang)).join(', '))}</p>
        </div>
      </div>

      <div class="grid-2">
        <div class="box">
          <h3>${km ? 'ភាសាកូដ & ឧបករណ៍សំខាន់ៗ' : 'Languages & Core Tools'}</h3>
          <p class="small"><strong>${km ? 'ភាសាកូដ' : 'Languages'}:</strong> ${escapeHtml(c.languages.join(', '))}</p>
          <p class="small"><strong>${km ? 'ឧបករណ៍ & Framework' : 'Tools & Frameworks'}:</strong> ${escapeHtml(c.frameworksAndTools.join(', '))}</p>
        </div>
        <div class="box">
          <h3>${km ? 'សំណួរត្រៀមសម្ភាសន៍បច្ចេកទេស' : 'Technical Interview Topics'}</h3>
          <ul>${(km ? c.interviewTopicsKm : c.interviewTopicsEn).map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul>
        </div>
      </div>

      <div class="grid-2">
        <div class="box">
          <h3>${km ? 'គម្រោង Portfolio ណែនាំសម្រាប់និស្សិត' : 'Recommended Portfolio Projects'}</h3>
          <ol>${(km ? c.portfolioProjectsKm : c.portfolioProjectsEn).map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ol>
        </div>
        <div class="box">
          <h3>${km ? 'បញ្ជីត្រួតពិនិត្យជំនាញ (Readiness Checklist)' : 'Skill Readiness Checklist'}</h3>
          <ul class="checks">${c.skills.map((s) => `<li><span class="chk">${doneSet.has(s.id) ? '☑' : '☐'}</span> ${escapeHtml(km ? s.labelKm : s.labelEn)}</li>`).join('')}</ul>
        </div>
      </div>
    </section>
  `).join('');

  return `<!doctype html>
<html lang="${km ? 'km' : 'en'}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(km ? 'សៀវភៅណែនាំអាជីព Computer Science' : 'CyberVerse CS Career Guide')}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&family=Kantumruy+Pro:wght@400;500;600;700&family=Noto+Sans+Khmer:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap" rel="stylesheet" />
  <style>
    @page { size: A4; margin: 12mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      color: #0f172a;
      background: #ffffff;
      font-family: "Kantumruy Pro", "Noto Sans Khmer", "Plus Jakarta Sans", sans-serif;
      font-size: 11px;
      line-height: 1.55;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .mono { font-family: "JetBrains Mono", monospace; font-size: 10px; }
    .small { font-size: 10px; }
    .muted { color: #64748b; }
    .cover {
      background: #090c12;
      color: #f8fafc;
      padding: 46px 40px;
      border-radius: 10px;
      min-height: 255mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      page-break-after: always;
    }
    .cover .accent { width: 86px; height: 4px; background: #10b981; margin-bottom: 18px; }
    .cover .eyebrow { color: #34d399; font-weight: 700; font-size: 11px; letter-spacing: 0.08em; }
    .cover h1 { font-size: 28px; line-height: 1.32; margin: 14px 0; color: #ffffff; }
    .cover p { color: #cbd5e1; font-size: 13px; max-width: 560px; line-height: 1.65; }
    .stats {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      background: #0e131b;
      border: 1px solid #1e293b;
      border-radius: 8px;
      padding: 18px;
      margin-top: 28px;
    }
    .stats div strong { display: block; font-size: 24px; color: #10b981; font-family: "JetBrains Mono", monospace; }
    .stats div span { font-size: 10px; color: #94a3b8; }
    h2.sec-title { font-size: 16px; border-bottom: 2px solid #0f172a; padding-bottom: 6px; margin: 0 0 12px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 18px; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; vertical-align: top; }
    th { background: #0f172a; color: #f8fafc; font-size: 10px; font-weight: 600; }
    .page-break { page-break-after: always; }
    .career-page { page-break-before: always; }
    .career-banner {
      background: #0f172a;
      color: #ffffff;
      padding: 16px 20px;
      border-radius: 8px;
      margin-bottom: 14px;
    }
    .career-banner .kicker { color: #34d399; font-size: 10px; font-weight: 700; margin-bottom: 4px; }
    .career-banner h2 { margin: 0; font-size: 18px; line-height: 1.35; }
    .career-banner .sub-en { color: #cbd5e1; font-size: 11px; margin-top: 2px; }
    .career-banner .meta-line { color: #94a3b8; font-size: 10px; margin-top: 8px; }
    .lead { margin: 0 0 10px; color: #334155; font-size: 11.5px; }
    .ladder { background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 12px; margin-bottom: 12px; font-size: 10.5px; color: #0f172a; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 10px; }
    .box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 12px; background: #ffffff; break-inside: avoid; }
    .box h3 { margin: 0 0 6px; font-size: 11.5px; color: #0f172a; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
    ul, ol { margin: 0; padding-left: 16px; }
    li { margin-bottom: 3px; }
    ul.checks { list-style: none; padding-left: 0; }
    .chk { font-family: "JetBrains Mono", monospace; color: #047857; margin-right: 4px; }
    .footer-note { margin-top: 20px; font-size: 10px; color: #94a3b8; border-top: 1px solid #1e293b; padding-top: 12px; }
  </style>
</head>
<body>
  <div class="cover">
    <div>
      <div class="accent"></div>
      <div class="eyebrow">CYBERVERSE ACADEMY &middot; COMPUTER SCIENCE EDITION</div>
      <h1>${escapeHtml(km ? 'សៀវភៅណែនាំអាជីព និងកញ្ចប់ឧបករណ៍ Computer Science' : 'Computer Science Career & Engineering Toolkit Guide')}</h1>
      <p>${escapeHtml(km
        ? 'ឯកសារណែនាំពេញលេញសម្រាប់និស្សិត Computer Science ដើម្បីយល់ដឹងពីទំនាក់ទំនងរវាងមុខវិជ្ជាសាកលវិទ្យាល័យ និងការងារពិតប្រាកដទាំង ១២ ផ្នែក ព្រមទាំងភារកិច្ចប្រចាំថ្ងៃ ភាសាកូដ ប្រាក់ខែប៉ាន់ស្មាន សំណួរសម្ភាសន៍ គម្រោង Portfolio និងឧបករណ៍វិស្វកម្មទាំង ៩។'
        : 'Comprehensive handbook connecting university Computer Science subjects to 12 real-world careers, daily engineering responsibilities, salary estimates, technical interview topics, portfolio projects, and 9 working interactive engineering tools.')}</p>
      <div class="stats">
        <div><strong>${CS_CAREER_PATHS.length}</strong><span>${km ? 'វិថីការងារពិត' : 'Career Paths'}</span></div>
        <div><strong>${CS_COURSES.length}</strong><span>${km ? 'មុខវិជ្ជាសាកលវិទ្យាល័យ' : 'CS Core Courses'}</span></div>
        <div><strong>${CS_TOOLS_CATALOG.length}</strong><span>${km ? 'ឧបករណ៍ប្រើផ្ទាល់' : 'Interactive Tools'}</span></div>
        <div><strong>${completedSkillIds.length}</strong><span>${km ? 'ជំនាញបានធីក' : 'Checked Skills'}</span></div>
      </div>
    </div>
    <div class="footer-note">
      <div><strong>${km ? 'រៀបចំសម្រាប់' : 'Prepared for'}:</strong> ${escapeHtml(studentName)}</div>
      <div><strong>${km ? 'កាលបរិច្ឆេទ' : 'Date'}:</strong> ${today} &middot; CyberVerse Platform</div>
      <div style="margin-top:6px;">${escapeHtml(km ? 'ចំណាំ៖ តួលេខប្រាក់ខែគឺជាការប៉ាន់ស្មានទីផ្សារសម្រាប់ជាឯកសារយោងប៉ុណ្ណោះ។' : 'Note: Salary ranges are market reference estimates and vary by experience and employer.')}</div>
    </div>
  </div>

  <div class="page-break">
    <h2 class="sec-title">${km ? '១. តារាងសង្ខេបអាជីព Computer Science ទាំង ១២ ផ្នែក' : '1. Summary of All 12 Computer Science Careers'}</h2>
    <table>
      <thead>
        <tr>
          <th style="width:28px;">#</th>
          <th>${km ? 'តួនាទីការងារ' : 'Career Role'}</th>
          <th>${km ? 'តម្រូវការ' : 'Demand'}</th>
          <th>${km ? 'ក្នុងស្រុក (USD/ខែ)' : 'Local Est.'}</th>
          <th>${km ? 'ពីចម្ងាយ (USD/ខែ)' : 'Remote Est.'}</th>
          <th>${km ? 'មុខវិជ្ជាសំខាន់' : 'Courses'}</th>
        </tr>
      </thead>
      <tbody>${summaryRows}</tbody>
    </table>

    <h2 class="sec-title">${km ? '២. ឧបករណ៍វិស្វកម្ម CS ទាំង ៩ ក្នុងកញ្ចប់ CyberVerse' : '2. Included 9 Interactive CS Engineering Tools'}</h2>
    <table>
      <thead>
        <tr>
          <th style="width:28px;">#</th>
          <th>${km ? 'ឧបករណ៍' : 'Tool'}</th>
          <th>${km ? 'ប្រើដោយតួនាទី' : 'Used By Roles'}</th>
          <th>${km ? 'សមត្ថភាពប្រើប្រាស់ពិត' : 'Capabilities'}</th>
        </tr>
      </thead>
      <tbody>${toolsRows}</tbody>
    </table>
  </div>

  ${careerSections}
</body>
</html>`;
}

/**
 * Triggers native browser Print -> Save as PDF inside a hidden temporary iframe
 * (zero window.open popups, 100% HarfBuzz Khmer font shaping support).
 */
export function printHtmlAsPdfViaIframe(html: string): void {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      window.setTimeout(() => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      }, 1500);
    }
  };

  if (iframe.contentWindow?.document.fonts?.ready) {
    void iframe.contentWindow.document.fonts.ready.then(() => {
      window.setTimeout(triggerPrint, 250);
    });
  } else {
    window.setTimeout(triggerPrint, 600);
  }
}
