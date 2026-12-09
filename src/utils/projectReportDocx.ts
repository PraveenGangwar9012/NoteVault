import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';

const COLORS = {
  primary: '4F46E5', // NoteVault Indigo
  primaryDark: '1E1B4B',
  accent: '0891B2', // Cyan accent
  headingText: '1E293B',
  bodyText: '334155',
  mutedText: '64748B',
  tintBg: 'EEF2FF',
  altRowBg: 'F8FAFC',
  border: 'CBD5E1',
  white: 'FFFFFF',
};

const FONT = 'Calibri';

function sectionHeading(num: string, title: string, pageBreakBefore = false): Paragraph {
  return new Paragraph({
    pageBreakBefore,
    spacing: { before: pageBreakBefore ? 0 : 180, after: 80 },
    border: {
      bottom: {
        color: COLORS.primary,
        style: BorderStyle.SINGLE,
        size: 8,
        space: 3,
      },
    },
    children: [
      new TextRun({
        text: `${num}. `,
        bold: true,
        size: 23,
        color: COLORS.primary,
        font: FONT,
      }),
      new TextRun({
        text: title,
        bold: true,
        size: 23,
        color: COLORS.primaryDark,
        font: FONT,
      }),
    ],
  });
}

function bodyParagraph(text: string, spacingAfter = 80): Paragraph {
  return new Paragraph({
    spacing: { after: spacingAfter, line: 252 },
    alignment: AlignmentType.JUSTIFIED,
    children: [
      new TextRun({
        text,
        size: 19,
        color: COLORS.bodyText,
        font: FONT,
      }),
    ],
  });
}

function bulletItem(lead: string, detail: string): Paragraph {
  return new Paragraph({
    spacing: { after: 65, line: 245 },
    indent: { left: 260, hanging: 150 },
    children: [
      new TextRun({
        text: '▪  ',
        bold: true,
        size: 18,
        color: COLORS.primary,
        font: FONT,
      }),
      new TextRun({
        text: `${lead}: `,
        bold: true,
        size: 19,
        color: COLORS.headingText,
        font: FONT,
      }),
      new TextRun({
        text: detail,
        size: 19,
        color: COLORS.bodyText,
        font: FONT,
      }),
    ],
  });
}

function numberedStep(step: string, lead: string, detail: string): Paragraph {
  return new Paragraph({
    spacing: { after: 65, line: 245 },
    indent: { left: 280, hanging: 200 },
    children: [
      new TextRun({
        text: `${step}. `,
        bold: true,
        size: 19,
        color: COLORS.primary,
        font: FONT,
      }),
      new TextRun({
        text: `${lead} — `,
        bold: true,
        size: 19,
        color: COLORS.headingText,
        font: FONT,
      }),
      new TextRun({
        text: detail,
        size: 19,
        color: COLORS.bodyText,
        font: FONT,
      }),
    ],
  });
}

function makeTableCell(
  text: string,
  options: {
    bold?: boolean;
    fill?: string;
    color?: string;
    widthPct?: number;
    size?: number;
  } = {}
): TableCell {
  return new TableCell({
    width: options.widthPct
      ? { size: options.widthPct, type: WidthType.PERCENTAGE }
      : undefined,
    shading: options.fill
      ? { type: ShadingType.CLEAR, color: 'auto', fill: options.fill }
      : undefined,
    margins: { top: 75, bottom: 75, left: 115, right: 115 },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: COLORS.border },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: COLORS.border },
      left: { style: BorderStyle.SINGLE, size: 4, color: COLORS.border },
      right: { style: BorderStyle.SINGLE, size: 4, color: COLORS.border },
    },
    children: [
      new Paragraph({
        spacing: { after: 0, line: 235 },
        children: [
          new TextRun({
            text,
            bold: options.bold ?? false,
            size: options.size ?? 18,
            color: options.color ?? COLORS.bodyText,
            font: FONT,
          }),
        ],
      }),
    ],
  });
}

export function buildProjectReportDocument(): Document {
  const reportDate = 'December 2026';

  const techStackTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          makeTableCell('Layer', {
            bold: true,
            fill: COLORS.primary,
            color: COLORS.white,
            widthPct: 24,
          }),
          makeTableCell('Technologies & Implementation Details', {
            bold: true,
            fill: COLORS.primary,
            color: COLORS.white,
            widthPct: 76,
          }),
        ],
      }),
      new TableRow({
        children: [
          makeTableCell('Frontend UI', { bold: true, fill: COLORS.altRowBg, widthPct: 24 }),
          makeTableCell(
            'React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, and Recharts (interactive semester & status charts) with Light/Dark themes and neon section frames.',
            { fill: COLORS.altRowBg, widthPct: 76 }
          ),
        ],
      }),
      new TableRow({
        children: [
          makeTableCell('Backend Server', { bold: true, widthPct: 24 }),
          makeTableCell(
            'Node.js + Express (server.ts), Multer memory uploads, server-side binary magic-byte validation (.pdf, .docx, .pptx up to 15 MB; avatars .png, .jpg, .webp up to 3 MB), and safe download routes.',
            { widthPct: 76 }
          ),
        ],
      }),
      new TableRow({
        children: [
          makeTableCell('Database & Auth', { bold: true, fill: COLORS.altRowBg, widthPct: 24 }),
          makeTableCell(
            'Firebase Authentication (Google Sign-In & Campus Email onboarding) and Cloud Firestore with role-based security rules (firestore.rules) and returning-user state sync.',
            { fill: COLORS.altRowBg, widthPct: 76 }
          ),
        ],
      }),
      new TableRow({
        children: [
          makeTableCell('AI Study Helper', { bold: true, widthPct: 24 }),
          makeTableCell(
            'Server-side Gemini API proxy (/api/study-helper) generating unit summaries, key exam topics, scoring tips, and practice questions.',
            { widthPct: 76 }
          ),
        ],
      }),
    ],
  });

  const rbacTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          makeTableCell('Role', {
            bold: true,
            fill: COLORS.primaryDark,
            color: COLORS.white,
            widthPct: 25,
          }),
          makeTableCell('Capabilities & Access Boundaries', {
            bold: true,
            fill: COLORS.primaryDark,
            color: COLORS.white,
            widthPct: 75,
          }),
        ],
      }),
      new TableRow({
        children: [
          makeTableCell('Student Contributor', { bold: true, fill: COLORS.altRowBg, widthPct: 25 }),
          makeTableCell(
            'Browse, filter, download, and bookmark approved notes; upload packets; add custom subjects; edit sidebar profile details; flag issues; and submit a Class Rep appeal.',
            { fill: COLORS.altRowBg, widthPct: 75 }
          ),
        ],
      }),
      new TableRow({
        children: [
          makeTableCell('Class Representative', { bold: true, widthPct: 25 }),
          makeTableCell(
            'All Student capabilities plus Review Queue moderation to approve or reject pending notes and resolve student reports. Cannot view or access the Admin Panel.',
            { widthPct: 75 }
          ),
        ],
      }),
      new TableRow({
        children: [
          makeTableCell('Platform Owner', { bold: true, fill: COLORS.tintBg, widthPct: 25 }),
          makeTableCell(
            'Exclusively accesses the Admin Panel (verified via praveengangwar9012@gmail.com) to approve/decline Class Rep appeals, assign/revoke Class Reps, and oversee platform governance.',
            { fill: COLORS.tintBg, widthPct: 75 }
          ),
        ],
      }),
    ],
  });

  const headerBanner = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: COLORS.primaryDark },
            margins: { top: 140, bottom: 140, left: 200, right: 200 },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 18, color: COLORS.accent },
              bottom: { style: BorderStyle.NONE, size: 0, color: COLORS.primaryDark },
              left: { style: BorderStyle.NONE, size: 0, color: COLORS.primaryDark },
              right: { style: BorderStyle.NONE, size: 0, color: COLORS.primaryDark },
            },
            children: [
              new Paragraph({
                spacing: { after: 40 },
                children: [
                  new TextRun({
                    text: 'PROJECT REPORT',
                    bold: true,
                    size: 16,
                    color: '38BDF8',
                    font: FONT,
                  }),
                ],
              }),
              new Paragraph({
                spacing: { after: 50 },
                children: [
                  new TextRun({
                    text: 'NoteVault — Digital Notes Sharing Platform',
                    bold: true,
                    size: 32,
                    color: COLORS.white,
                    font: FONT,
                  }),
                ],
              }),
              new Paragraph({
                spacing: { after: 0 },
                children: [
                  new TextRun({
                    text: 'Full-Stack Academic Repository, Peer Moderation & AI Study Assistant Web Application',
                    size: 19,
                    color: 'E0E7FF',
                    font: FONT,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: COLORS.tintBg },
            margins: { top: 70, bottom: 70, left: 200, right: 200 },
            borders: {
              top: { style: BorderStyle.NONE, size: 0, color: COLORS.tintBg },
              bottom: { style: BorderStyle.SINGLE, size: 6, color: COLORS.primary },
              left: { style: BorderStyle.NONE, size: 0, color: COLORS.tintBg },
              right: { style: BorderStyle.NONE, size: 0, color: COLORS.tintBg },
            },
            children: [
              new Paragraph({
                spacing: { after: 0 },
                children: [
                  new TextRun({ text: 'Platform Owner: ', bold: true, size: 17, color: COLORS.primaryDark, font: FONT }),
                  new TextRun({ text: 'Praveen Gangwar (praveengangwar9012@gmail.com)', size: 17, color: COLORS.bodyText, font: FONT }),
                  new TextRun({ text: '   |   Date: ', bold: true, size: 17, color: COLORS.primaryDark, font: FONT }),
                  new TextRun({ text: reportDate, size: 17, color: COLORS.bodyText, font: FONT }),
                  new TextRun({ text: '   |   Stack: ', bold: true, size: 17, color: COLORS.primaryDark, font: FONT }),
                  new TextRun({ text: 'React, Express, Firebase, Gemini AI', size: 17, color: COLORS.bodyText, font: FONT }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  return new Document({
    creator: 'NoteVault',
    title: 'NoteVault — Digital Notes Sharing Platform Project Report',
    description: 'Two-page technical project report for the NoteVault academic notes platform.',
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 720,
              bottom: 720,
              left: 864,
              right: 864,
            },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: 'NoteVault — Digital Notes Sharing Platform | Project Report',
                    size: 15,
                    color: COLORS.mutedText,
                    font: FONT,
                    italics: true,
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: 'NoteVault Academic Repository  •  Page ',
                    size: 16,
                    color: COLORS.mutedText,
                    font: FONT,
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    size: 16,
                    color: COLORS.mutedText,
                    font: FONT,
                  }),
                  new TextRun({
                    text: ' of ',
                    size: 16,
                    color: COLORS.mutedText,
                    font: FONT,
                  }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    size: 16,
                    color: COLORS.mutedText,
                    font: FONT,
                  }),
                ],
              }),
            ],
          }),
        },
        children: [
          // ==================== PAGE 1 ====================
          headerBanner,

          sectionHeading('1', 'Executive Summary & Problem Statement'),
          bodyParagraph(
            'Students across schools and colleges frequently exchange lecture notes over chat groups where files become buried, unverified, or poorly labeled. NoteVault solves this by delivering a centralized Digital Notes Sharing Platform organized by Course, Semester, Subject, and Unit, backed by peer moderation, binary file validation, and cloud persistence.'
          ),
          bulletItem(
            'Comprehensive Academic Catalog',
            'Covers major school and college subjects—including Engineering Mathematics, Digital Electronics, Java, Design Thinking, Operating Systems, and DBMS—plus user-created custom subjects.'
          ),
          bulletItem(
            'Accountable Governance',
            'Approved Class Representatives verify pending uploads in the Review Queue, while an Owner-only Admin Panel governs Class Rep appeals and role delegation.'
          ),

          sectionHeading('2', 'System Architecture & Technology Stack'),
          bodyParagraph(
            'NoteVault uses a modular client-server architecture combining a React SPA, an Express verification and AI proxy server, and Firebase cloud persistence.',
            80
          ),
          techStackTable,

          sectionHeading('3', 'Core Functional Modules'),
          bulletItem(
            'Browse Notes & Analytics Dashboard',
            'Live KPI metrics, interactive Recharts semester bar/area and status donut charts, multi-criteria filtering (Course, Semester, Subject, Unit, Status), and Table/Grid views.'
          ),
          bulletItem(
            'Secure Upload & Custom Subjects',
            'Drag-and-drop PDF/DOCX/PPTX uploader with required syllabus metadata, on-the-fly custom subject creation, and dual client/server magic-byte inspection.'
          ),
          bulletItem(
            'Onboarding, Profile Details & Data Sync',
            'First-time sign-in role choice (Student or Class Rep appeal), editable sidebar Profile Details (verified avatar photo, DOB with auto-age, roll number, course/semester, bio), and automatic data restoration for returning users.'
          ),
          bulletItem(
            'My Library & AI Study Helper',
            'Personal bookmark shelf, verified file downloads, note flagging, and AI-generated exam summaries, tips, and practice questions.'
          ),

          // ==================== PAGE 2 ====================
          sectionHeading('4', 'Role-Based Access Control (RBAC) & Security', true),
          bodyParagraph(
            'Least-privilege access control is enforced in both the React interface and server-side Cloud Firestore rules (firestore.rules).',
            80
          ),
          rbacTable,
          new Paragraph({ spacing: { before: 70, after: 30 } }),
          bulletItem(
            'Binary Magic-Byte Validation',
            'Uploaded notes (%PDF- / PK ZIP OOXML headers) and avatars (PNG/JPEG/WebP signatures) are verified byte-by-byte on Express to reject spoofed executables.'
          ),
          bulletItem(
            'Path Confinement & Safe Downloads',
            'Download endpoints enforce strict filename regex checks, directory boundary guards against path traversal, and X-Content-Type-Options: nosniff headers.'
          ),
          bulletItem(
            'Owner-Only Admin Visibility',
            'The Admin Panel navigation item, links, and view render exclusively for the verified platform owner email, hiding admin controls from guests, students, and non-owner Class Reps.'
          ),

          sectionHeading('5', 'End-to-End Platform Workflow'),
          numberedStep(
            '1',
            'Sign-In & Onboarding',
            'Users authenticate via Google or Campus Email; returning accounts restore bookmarks and profile data, while new users select Student or submit a Class Rep appeal.'
          ),
          numberedStep(
            '2',
            'Upload & Validation',
            'Contributors attach syllabus metadata and a document; Express verifies magic bytes and queues the submission as Pending.'
          ),
          numberedStep(
            '3',
            'Moderation & Admin Review',
            'Class Reps approve/reject pending notes and resolve reports in the Review Queue, while the Owner handles appeals and role assignments in the Admin Panel.'
          ),
          numberedStep(
            '4',
            'Discovery & Revision',
            'Approved notes update live dashboard charts immediately and are ready for bookmarking, downloading, and AI-assisted study guides.'
          ),

          sectionHeading('6', 'Testing & Quality Verification'),
          bodyParagraph(
            'Quality was verified through 34 automated unit tests (node:test) covering file/image magic-byte validation, analytics aggregation, owner RBAC helpers, Firestore security rules, and Word report generation; strict TypeScript linting (tsc --noEmit) and Vite production builds; and headless Chromium (Playwright) browser tests verifying zero console errors, profile editing, moderation workflows, and owner-only Admin Panel gating.'
          ),

          sectionHeading('7', 'Conclusion & Future Scope'),
          bodyParagraph(
            'NoteVault delivers a secure, organized, and scalable digital notes ecosystem for schools and colleges, replacing chaotic file sharing with structured academic discovery and peer-verified quality.'
          ),
          bulletItem(
            'Future Enhancements',
            'Full-text PDF OCR search, faculty endorsement badges, offline PWA caching for low-connectivity campuses, and multi-year past exam archives.'
          ),
        ],
      },
    ],
  });
}

export async function generateProjectReportBuffer(): Promise<Buffer> {
  const doc = buildProjectReportDocument();
  return Packer.toBuffer(doc);
}
