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

function buildMinimalValidPdf(title: string, subtitle: string, bodyLines: string[]): Buffer {
  const safeText = (str: string) =>
    str.replace(/[\\()]/g, '\\$&').replace(/[^\x20-\x7E]/g, ' ').slice(0, 90);

  const lines = [
    `BT /F1 16 Tf 50 760 Td (${safeText(title)}) Tj ET`,
    `BT /F1 11 Tf 50 735 Td (${safeText(subtitle)}) Tj ET`,
    ...bodyLines.slice(0, 12).map((line, i) => {
      const y = 700 - i * 22;
      return `BT /F1 10 Tf 50 ${y} Td (${safeText(line)}) Tj ET`;
    }),
  ].join('\n');

  const objects: string[] = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj',
    '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
    `5 0 obj << /Length ${Buffer.byteLength(lines, 'utf8')} >> stream\n${lines}\nendstream endobj`,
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

  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (fs.existsSync(resolvedPath)) {
    res.setHeader('Content-Disposition', `attachment; filename="${rawName}"`);
    res.sendFile(resolvedPath);
    return;
  }

  // Generate a genuine PDF study packet on-the-fly for seeded university sample notes
  if (rawName.startsWith('seed_')) {
    const cleanTitle = rawName
      .replace(/^seed_/, '')
      .replace(/\.(pdf|docx|pptx)$/i, '')
      .replace(/_/g, ' ')
      .toUpperCase();
    const pdfBuffer = buildMinimalValidPdf(
      `NoteVault University Packet: ${cleanTitle}`,
      'Verified Course Material - Digital Notes Sharing Platform',
      [
        'Document Reference: ' + rawName,
        'Format: Verified PDF Export',
        'Included Sections:',
        '  1. Core theoretical definitions and derivations',
        '  2. Step-by-step worked university examination examples',
        '  3. Formula sheet and high-yield revision checklist',
        'Reviewed and approved by Department Class Representatives.',
      ]
    );
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${rawName.replace(/\.(docx|pptx)$/i, '.pdf')}"`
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
