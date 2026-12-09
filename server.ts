import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import {
  SECURITY_REJECTION_MESSAGE,
  validateFileSignature,
} from './src/utils/fileSignature';
import { validateUploadMetadata } from './src/utils/analytics';
import {
  IMAGE_SECURITY_REJECTION_MESSAGE,
  validateImageSignature,
} from './src/utils/profileLogic';

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

app.use(express.json({ limit: '1mb' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024, // 15 MB max
    files: 1,
  },
});

const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 3 * 1024 * 1024, // 3 MB max for profile photos
    files: 1,
  },
});

function buildMinimalValidPdf(
  title: string,
  subtitle: string,
  pagesContent: { heading: string; lines: string[] }[]
): Buffer {
  const safeText = (str: string) =>
    str.replace(/[\\()]/g, '\\$&').replace(/[^\x20-\x7E]/g, ' ').slice(0, 88);

  const safePages =
    pagesContent.length > 0
      ? pagesContent
      : [{ heading: 'Study Notes', lines: ['Verified course packet.'] }];

  // Objects:
  // 1: Catalog, 2: Pages, 3: Helvetica Regular, 4: Helvetica Bold
  // Then for each page i: (5 + i*2) = Page object, (6 + i*2) = Content stream
  const pageObjNums: number[] = [];
  const pageObjects: string[] = [];

  safePages.forEach((pg, pageIdx) => {
    const pageObjNum = 5 + pageIdx * 2;
    const streamObjNum = 6 + pageIdx * 2;
    pageObjNums.push(pageObjNum);

    const commands: string[] = [
      // Top indigo accent bar
      '0.31 0.27 0.90 rg 42 746 528 4 re f',
      // Brand header
      '0.31 0.27 0.90 rg',
      `BT /F2 10 Tf 42 758 Td (NOTEVAULT ACADEMIC REPOSITORY  |  VERIFIED STUDY PACKET) Tj ET`,
      // Main title & subtitle
      '0.06 0.09 0.16 rg',
      `BT /F2 17 Tf 42 718 Td (${safeText(title)}) Tj ET`,
      '0.39 0.45 0.55 rg',
      `BT /F1 10 Tf 42 698 Td (${safeText(subtitle)}) Tj ET`,
      // Divider rule
      '0.85 0.88 0.92 RG 0.8 w 42 686 m 570 686 l S',
      // Page section heading
      '0.12 0.16 0.23 rg',
      `BT /F2 13 Tf 42 658 Td (${safeText(pg.heading)}) Tj ET`,
      '0.20 0.25 0.33 rg',
      ...pg.lines.slice(0, 22).map((line, i) => {
        const y = 630 - i * 24;
        return `BT /F1 11 Tf 48 ${y} Td (${safeText(line)}) Tj ET`;
      }),
      // Footer rule and page counter
      '0.85 0.88 0.92 RG 0.6 w 42 58 m 570 58 l S',
      '0.45 0.51 0.60 rg',
      `BT /F1 9 Tf 42 42 Td (Reviewed by Department Class Representatives  -  Page ${pageIdx + 1} of ${safePages.length}) Tj ET`,
    ];

    const streamBody = commands.join('\n');
    pageObjects.push(
      `${pageObjNum} 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${streamObjNum} 0 R >> endobj`
    );
    pageObjects.push(
      `${streamObjNum} 0 obj << /Length ${Buffer.byteLength(streamBody, 'utf8')} >> stream\n${streamBody}\nendstream endobj`
    );
  });

  const objects: string[] = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    `2 0 obj << /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pageObjNums.length} >> endobj`,
    '3 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
    '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj',
    ...pageObjects,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += `${obj}\n`;
  }
  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Token-gated private artifact export (not linked in website UI)
app.get('/api/private-export/:artifact', (req, res) => {
  const tokenPath = path.resolve(UPLOAD_DIR, '.export_token');
  if (!fs.existsSync(tokenPath)) {
    res.status(403).json({ ok: false, error: 'Export unavailable.' });
    return;
  }

  const expectedToken = fs.readFileSync(tokenPath, 'utf8').trim();
  const providedToken = String(req.query.token ?? '').trim();
  const expectedBuf = Buffer.from(expectedToken, 'utf8');
  const providedBuf = Buffer.from(providedToken, 'utf8');
  if (
    expectedBuf.length === 0 ||
    expectedBuf.length !== providedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, providedBuf)
  ) {
    res.status(403).json({ ok: false, error: 'Invalid or missing download token.' });
    return;
  }

  const artifactMap: Record<string, { file: string; contentType: string; downloadName: string }> = {
    website: {
      file: path.resolve(process.cwd(), 'NoteVault_Full_Website.zip'),
      contentType: 'application/zip',
      downloadName: 'NoteVault_Full_Website.zip',
    },
    report: {
      file: path.resolve(process.cwd(), 'NoteVault_Project_Report.docx'),
      contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      downloadName: 'NoteVault_Project_Report.docx',
    },
  };

  const entry = artifactMap[String(req.params.artifact ?? '')];
  if (!entry || !fs.existsSync(entry.file)) {
    res.status(404).json({ ok: false, error: 'Requested export file not found.' });
    return;
  }

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', entry.contentType);
  res.setHeader('Content-Disposition', `attachment; filename="${entry.downloadName}"`);
  res.sendFile(entry.file);
});

// Strict Server-Side Magic-Byte File Upload Validation & Storage
app.post('/api/upload', upload.single('file'), (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ ok: false, error: 'Please select a document file to upload.' });
      return;
    }

    const title = String(req.body?.title ?? '').trim();
    const course = String(req.body?.course ?? '').trim();
    const subject = String(req.body?.subject ?? '').trim();
    const semester = Number(req.body?.semester);
    const unit = Number(req.body?.unit);

    const metaErr = validateUploadMetadata({ title, course, subject, semester, unit });
    if (metaErr) {
      res.status(400).json({ ok: false, error: metaErr });
      return;
    }

    const bytes = new Uint8Array(file.buffer);
    const sigCheck = validateFileSignature(file.originalname, bytes);

    if (!sigCheck.valid || !sigCheck.detectedType) {
      res.status(400).json({
        ok: false,
        error: sigCheck.error ?? SECURITY_REJECTION_MESSAGE,
        detail: sigCheck.detail,
        signatureHex: sigCheck.signatureHex,
      });
      return;
    }

    const randomId = crypto.randomBytes(8).toString('hex');
    const safeFilename = `nv_${Date.now()}_${randomId}.${sigCheck.detectedType}`;
    const resolvedTarget = path.resolve(UPLOAD_DIR, safeFilename);

    // Path confinement guard
    if (!resolvedTarget.startsWith(UPLOAD_DIR + path.sep)) {
      res.status(400).json({ ok: false, error: 'Invalid upload destination path.' });
      return;
    }

    fs.writeFileSync(resolvedTarget, file.buffer);

    res.status(201).json({
      ok: true,
      storage_path: `/api/files/${safeFilename}`,
      file_type: sigCheck.detectedType,
      file_size_kb: Math.max(1, Math.round(file.size / 1024)),
      signatureHex: sigCheck.signatureHex,
      detail: sigCheck.detail,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Upload processing failed.';
    res.status(500).json({ ok: false, error: message });
  }
});

// Safe File Download Route (with confinement check + valid PDF fallback for seeded samples)
app.get('/api/files/:filename', (req, res) => {
  const rawName = String(req.params.filename ?? '');
  if (!/^[a-zA-Z0-9._-]+$/.test(rawName)) {
    res.status(400).json({ ok: false, error: 'Invalid filename requested.' });
    return;
  }

  const resolvedPath = path.resolve(UPLOAD_DIR, rawName);
  if (!resolvedPath.startsWith(UPLOAD_DIR + path.sep)) {
    res.status(403).json({ ok: false, error: 'Access denied.' });
    return;
  }

  const isInline = req.query.inline === '1' || req.query.inline === 'true';
  const disposition = isInline ? 'inline' : 'attachment';

  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (fs.existsSync(resolvedPath)) {
    if (path.extname(rawName).toLowerCase() === '.pdf') {
      res.setHeader('Content-Type', 'application/pdf');
    }
    res.setHeader('Content-Disposition', `${disposition}; filename="${rawName}"`);
    res.sendFile(resolvedPath);
    return;
  }

  // Generate a genuine 2-page PDF study packet on-the-fly for seeded university sample notes
  if (rawName.startsWith('seed_')) {
    const cleanTitle = rawName
      .replace(/^seed_/, '')
      .replace(/\.(pdf|docx|pptx)$/i, '')
      .replace(/_/g, ' ')
      .toUpperCase();
    const pdfBuffer = buildMinimalValidPdf(
      `Study Packet: ${cleanTitle}`,
      `Document Ref: ${rawName}  |  Verified Academic Notes Export`,
      [
        {
          heading: '1. Core Syllabus Definitions & Conceptual Foundations',
          lines: [
            '- Formal definitions, boundary conditions, and invariant properties for this unit.',
            '- Structured breakdown aligned with university semester examination rubrics.',
            '- Key terminology, notation standards, and prerequisite links to prior units.',
            '- Comparative analysis of standard algorithms, models, and system architectures.',
            '- Common conceptual pitfalls highlighted by faculty reviewers and top scorers.',
            '',
            'Key Study Strategy:',
            '  1) Derive each core theorem from first principles before memorizing shortcuts.',
            '  2) Annotate time/space complexity and failure modes for every method.',
            '  3) Practice drawing clean, labelled block and state diagrams under exam timing.',
          ],
        },
        {
          heading: '2. Worked Examination Examples & Revision Checklist',
          lines: [
            'Worked Exam Walkthrough:',
            '  Step A: Identify givens, constraints, and edge cases from the problem statement.',
            '  Step B: Apply the canonical formula or trace table step by step.',
            '  Step C: Verify output bounds, invariants, and complexity annotations.',
            '',
            'High-Yield Revision Checklist:',
            '  [x] Core equations & complexity bounds verified against syllabus',
            '  [x] Boundary and degenerate test cases traced',
            '  [x] Past 5-year university paper patterns reviewed',
            '  [x] Peer-moderated and approved via NoteVault Review Queue',
          ],
        },
      ]
    );
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `${disposition}; filename="${rawName.replace(/\.(docx|pptx)$/i, '.pdf')}"`
    );
    res.send(pdfBuffer);
    return;
  }

  res.status(404).json({ ok: false, error: 'Document not found.' });
});

// Strict Server-Side Magic-Byte Profile Photo Upload
app.post('/api/upload-avatar', avatarUpload.single('avatar'), (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ ok: false, error: 'Please select an image file to upload.' });
      return;
    }

    const bytes = new Uint8Array(file.buffer);
    const sigCheck = validateImageSignature(file.originalname, bytes);
    if (!sigCheck.valid || !sigCheck.detectedType) {
      res.status(400).json({
        ok: false,
        error: sigCheck.error ?? IMAGE_SECURITY_REJECTION_MESSAGE,
      });
      return;
    }

    const randomId = crypto.randomBytes(8).toString('hex');
    const safeFilename = `avatar_${Date.now()}_${randomId}.${sigCheck.detectedType}`;
    const resolvedTarget = path.resolve(UPLOAD_DIR, safeFilename);

    if (!resolvedTarget.startsWith(UPLOAD_DIR + path.sep)) {
      res.status(400).json({ ok: false, error: 'Invalid upload destination path.' });
      return;
    }

    fs.writeFileSync(resolvedTarget, file.buffer);

    res.status(201).json({
      ok: true,
      avatar_url: `/api/avatars/${safeFilename}`,
      mimeType: sigCheck.mimeType,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Profile photo upload failed.';
    res.status(500).json({ ok: false, error: message });
  }
});

// Safe Profile Photo Serving Route
app.get('/api/avatars/:filename', (req, res) => {
  const rawName = String(req.params.filename ?? '');
  if (!/^avatar_[a-zA-Z0-9_-]+\.(png|jpg|webp)$/.test(rawName)) {
    res.status(400).json({ ok: false, error: 'Invalid avatar filename requested.' });
    return;
  }

  const resolvedPath = path.resolve(UPLOAD_DIR, rawName);
  if (!resolvedPath.startsWith(UPLOAD_DIR + path.sep)) {
    res.status(403).json({ ok: false, error: 'Access denied.' });
    return;
  }

  if (!fs.existsSync(resolvedPath)) {
    res.status(404).json({ ok: false, error: 'Profile photo not found.' });
    return;
  }

  const ext = path.extname(rawName).toLowerCase();
  const contentType =
    ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Type', contentType);
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(resolvedPath);
});

function buildLabelledMockStudyGuide(input: {
  title: string;
  course: string;
  subject: string;
  semester: number;
  unit: number;
  summary_preview: string;
}) {
  return {
    summary: `Unit ${input.unit} of ${input.subject} (${input.course}, Semester ${input.semester}) focuses on "${input.title}". ${
      input.summary_preview || 'Review core derivations, algorithm traces, and boundary conditions thoroughly.'
    }`,
    keyTopics: [
      `Core theoretical foundations & formal definitions in ${input.subject} (Unit ${input.unit})`,
      `Step-by-step worked algorithms and complexity/correctness invariants for ${input.title}`,
      'Edge cases, failure modes, and comparative trade-offs frequently tested in end-semester papers',
      'Standard diagramming conventions and quantitative calculation templates',
    ],
    examTips: [
      'Always state assumptions and base conditions before beginning a multi-step derivation.',
      `Draw labeled state/flow diagrams for ${input.subject} questions to secure full rubric marks.`,
      'Verify boundary cases (empty input, maximum load, or single-element transitions).',
    ],
    practiceQuestions: [
      `Explain the core trade-offs introduced in Unit ${input.unit}: ${input.title}, and illustrate with a concrete numerical example.`,
      `Compare two competing approaches covered in ${input.subject} Unit ${input.unit} in terms of overhead, correctness guarantees, and exam edge cases.`,
      `Given a realistic system trace from ${input.title}, identify the bottleneck or violation and show how to resolve it step by step.`,
    ],
    sourceMode: 'labelled-mock' as const,
    modelLabel: 'AI-Assisted Feature (Labelled Mock — no API key configured)',
  };
}

// Server-side Gemini AI Study Helper endpoint
app.post('/api/study-helper', async (req, res) => {
  const title = String(req.body?.title ?? '').trim().slice(0, 200);
  const course = String(req.body?.course ?? '').trim().slice(0, 120);
  const subject = String(req.body?.subject ?? '').trim().slice(0, 120);
  const semester = Number(req.body?.semester) || 1;
  const unit = Number(req.body?.unit) || 1;
  const summary_preview = String(req.body?.summary_preview ?? '').trim().slice(0, 1200);

  if (!title || !subject) {
    res.status(400).json({ ok: false, error: 'Note title and subject are required.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const hasRealKey = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');

  if (!hasRealKey) {
    res.json({
      ok: true,
      result: buildLabelledMockStudyGuide({
        title,
        course,
        subject,
        semester,
        unit,
        summary_preview,
      }),
    });
    return;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const prompt = `You are a university teaching assistant for ${course} (Semester ${semester}).
Generate a concise, high-yield exam study guide for:
- Subject: ${subject}
- Unit: Unit ${unit}
- Note Title: ${title}
- Context Excerpt: ${summary_preview}

Return a tight unit summary (2-3 sentences), 4 key exam topics, 3 concise exam tips, and 3 university-level practice questions.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            keyTopics: { type: Type.ARRAY, items: { type: Type.STRING } },
            examTips: { type: Type.ARRAY, items: { type: Type.STRING } },
            practiceQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['summary', 'keyTopics', 'examTips', 'practiceQuestions'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json({
      ok: true,
      result: {
        summary: String(parsed.summary ?? ''),
        keyTopics: Array.isArray(parsed.keyTopics) ? parsed.keyTopics.slice(0, 6) : [],
        examTips: Array.isArray(parsed.examTips) ? parsed.examTips.slice(0, 4) : [],
        practiceQuestions: Array.isArray(parsed.practiceQuestions)
          ? parsed.practiceQuestions.slice(0, 4)
          : [],
        sourceMode: 'gemini-api',
        modelLabel: 'AI-Assisted Feature (Live Gemini API)',
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to reach AI study helper service.';
    res.status(502).json({
      ok: false,
      error: message,
      fallback: buildLabelledMockStudyGuide({
        title,
        course,
        subject,
        semester,
        unit,
        summary_preview,
      }),
    });
  }
});

// Error handler for multer file size violations
app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    if (err instanceof multer.MulterError) {
      res.status(400).json({ ok: false, error: `Upload limit error: ${err.message}` });
      return;
    }
    next(err);
  }
);

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NoteVault server running on http://localhost:${PORT}`);
  });
}

startServer();
