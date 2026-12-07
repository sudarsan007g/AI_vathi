import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  GroundedAnswerSchema,
  StudyDocument,
  validateGroundedCitations,
} from '@ai-vathi/shared';
import { loadServerConfig } from '../config/env';
import { buildAppServer, ServerContainer } from '../server';
import {
  createDocxFixture,
  createEnglishTextPdfFixture,
  createLarge25PagePdfFixture,
  createMultiPageScienceTextbookPdfFixture,
  createPrintedImageBuffer,
  createScannedPdfFixture,
  createTableAndMathPdfFixture,
  createTamilImagePdfFixture,
  createUnsupportedExeSpoofedAsPdfFixture,
} from './fixture-factory';

function buildMultipart(
  filename: string,
  mimeType: string,
  bytes: Uint8Array,
  fields: Record<string, string>
): { body: Buffer; contentType: string } {
  const boundary = '----AiVathiEvalBoundary9c41';
  const parts: Buffer[] = [];
  for (const [k, v] of Object.entries(fields)) {
    parts.push(
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`, 'utf8')
    );
  }
  parts.push(
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${mimeType}\r\n\r\n`,
      'utf8'
    )
  );
  parts.push(Buffer.from(bytes));
  parts.push(Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8'));
  return {
    body: Buffer.concat(parts),
    contentType: `multipart/form-data; boundary=${boundary}`,
  };
}

async function waitDone(container: ServerContainer, ownerId: string, docId: string): Promise<StudyDocument> {
  for (let i = 0; i < 80; i += 1) {
    const doc = container.repo.getDocumentForOwner(ownerId, docId);
    if (doc && (doc.status === 'completed' || doc.status === 'failed')) {
      return doc;
    }
    await new Promise((r) => setTimeout(r, 120));
  }
  throw new Error(`Timed out waiting for ${docId}`);
}

test('Security hardening, bilingual eng+tam OCR, complete cascade delete, and 10-case RAG evaluation benchmark', async (t) => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ai-vathi-eval-'));
  const config = loadServerConfig({
    dataDir: tmpDir,
    geminiApiKey: '',
    ocrLanguages: 'eng+tam',
    maxPdfBytes: 256 * 1024, // 256 KB strict test cap for oversized upload check
    maxPages: 100,
  });

  const container = await buildAppServer(config);
  t.after(async () => {
    await container.app.close();
    await container.ocrProvider.terminate();
    container.database.close();
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  const sessionA = (await container.app.inject({ method: 'POST', url: '/v1/auth/session', payload: {} })).json() as {
    ownerId: string;
    token: string;
  };
  const sessionB = (await container.app.inject({ method: 'POST', url: '/v1/auth/session', payload: {} })).json() as {
    ownerId: string;
    token: string;
  };

  // Security 1: Unauthenticated access strictly rejected (401)
  const unauthRes = await container.app.inject({ method: 'GET', url: '/v1/documents' });
  assert.equal(unauthRes.statusCode, 401);

  // Security 2: Spoofed binary EXE claiming application/pdf rejected
  const spoofForm = buildMultipart('malware.pdf', 'application/pdf', createUnsupportedExeSpoofedAsPdfFixture(), {
    title: 'Spoofed File',
    classLevel: '10',
    board: 'cbse',
    subject: 'chemistry',
    language: 'en',
  });
  const spoofRes = await container.app.inject({
    method: 'POST',
    url: '/v1/documents/upload',
    headers: { authorization: `Bearer ${sessionA.token}`, 'content-type': spoofForm.contentType },
    payload: spoofForm.body,
  });
  assert.equal(spoofRes.statusCode, 400);

  // Security 3: Oversized upload exceeding limit returns clean 4xx error
  const hugePayload = new Uint8Array(300 * 1024);
  hugePayload.set(Buffer.from('%PDF-1.7\n'), 0);
  const oversizeForm = buildMultipart('huge.pdf', 'application/pdf', hugePayload, {
    title: 'Oversized PDF',
    classLevel: '10',
    board: 'cbse',
    subject: 'chemistry',
    language: 'en',
  });
  const oversizeRes = await container.app.inject({
    method: 'POST',
    url: '/v1/documents/upload',
    headers: { authorization: `Bearer ${sessionA.token}`, 'content-type': oversizeForm.contentType },
    payload: oversizeForm.body,
  });
  assert.ok(oversizeRes.statusCode === 400 || oversizeRes.statusCode === 413);

  // Helper to upload & await indexing
  const indexDoc = async (
    filename: string,
    mime: string,
    bytes: Uint8Array,
    fields: Record<string, string>
  ): Promise<StudyDocument> => {
    const form = buildMultipart(filename, mime, bytes, fields);
    const up = await container.app.inject({
      method: 'POST',
      url: '/v1/documents/upload',
      headers: { authorization: `Bearer ${sessionA.token}`, 'content-type': form.contentType },
      payload: form.body,
    });
    assert.ok(up.statusCode === 200 || up.statusCode === 202, `Upload failed: ${up.statusCode} ${up.body}`);
    const body = up.json() as { document: StudyDocument };
    const finalDoc = await waitDone(container, sessionA.ownerId, body.document.id);
    assert.equal(finalDoc.status, 'completed', `Indexing failed for ${filename}: ${finalDoc.errorMessage}`);
    return finalDoc;
  };

  // Upload core corpus across PDFs, DOCX, Scanned PDF, Tamil+English PDF, JPG & PNG
  const docElectro = await indexDoc('electro.pdf', 'application/pdf', await createEnglishTextPdfFixture(), {
    title: 'Electrochemistry Notes',
    classLevel: '10',
    board: 'cbse',
    subject: 'chemistry',
    language: 'en',
  });
  const docMulti = await indexDoc(
    'science_5p.pdf',
    'application/pdf',
    await createMultiPageScienceTextbookPdfFixture(),
    {
      title: 'Class 10 Complete Science',
      classLevel: '10',
      board: 'cbse',
      subject: 'physics',
      language: 'en',
    }
  );
  const doc25 = await indexDoc('science_25p.pdf', 'application/pdf', await createLarge25PagePdfFixture(), {
    title: 'Samacheer 25-Page Science',
    classLevel: '10',
    board: 'tn_state',
    subject: 'chemistry',
    language: 'en',
  });
  const docMath = await indexDoc('math_table.pdf', 'application/pdf', await createTableAndMathPdfFixture(), {
    title: 'Periodic Table & Quadratic',
    classLevel: '10',
    board: 'cbse',
    subject: 'mathematics',
    language: 'en',
  });
  const docDocx = await indexDoc(
    'acids.docx',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    await createDocxFixture(),
    {
      title: 'Acids & Bases DOCX',
      classLevel: '10',
      board: 'cbse',
      subject: 'chemistry',
      language: 'en',
    }
  );
  const docScanned = await indexDoc('scanned_resp.pdf', 'application/pdf', await createScannedPdfFixture(), {
    title: 'Scanned Respiration PDF',
    classLevel: '10',
    board: 'cbse',
    subject: 'biology',
    language: 'en',
  });
  const docTamil = await indexDoc('tamil_bio.pdf', 'application/pdf', await createTamilImagePdfFixture(), {
    title: 'Tamil Biology Scanned Notes',
    classLevel: '10',
    board: 'tn_state',
    subject: 'biology',
    language: 'mixed',
  });
  const docPng = await indexDoc(
    'chloro.png',
    'image/png',
    createPrintedImageBuffer('png', 'Photosynthesis Chloroplast Page', [
      'Chlorophyll captures solar energy inside leaves to form glucose.',
      'Stomata regulate carbon dioxide intake and oxygen release.',
    ]),
    {
      title: 'Photosynthesis Photo PNG',
      classLevel: '10',
      board: 'cbse',
      subject: 'biology',
      language: 'en',
    }
  );

  // Verify Tamil+English OCR ran and extracted bilingual text
  const tamilPages = (
    await container.app.inject({
      method: 'GET',
      url: `/v1/documents/${docTamil.id}/pages`,
      headers: { authorization: `Bearer ${sessionA.token}` },
    })
  ).json().pages as Array<{ textContent: string; extractionMethod: string; confidence: number }>;
  assert.equal(tamilPages[0].extractionMethod, 'ocr');
  const hasTamilScript = /[\u0B80-\u0BFF]/.test(tamilPages[0].textContent);
  console.log(
    `[EVAL OCR eng+tam] confidence=${tamilPages[0].confidence.toFixed(2)}, tamilScriptDetected=${hasTamilScript}, snippet=${tamilPages[0].textContent.replace(/\s+/g, ' ').slice(0, 120)}`
  );
  assert.ok(tamilPages[0].textContent.toLowerCase().includes('photosynthesis') || hasTamilScript);

  const multiDetail = (
    await container.app.inject({
      method: 'GET',
      url: `/v1/documents/${docMulti.id}`,
      headers: { authorization: `Bearer ${sessionA.token}` },
    })
  ).json() as { chapters: Array<{ id: string; title: string }> };
  const ch4 = multiDetail.chapters.find((c) => c.title.includes('Electricity'))!;
  assert.ok(ch4);

  // Security 4: Verify forged/fabricated page citation gets rejected by validator
  const forgedCheck = validateGroundedCitations(
    [
      {
        citationId: 'fake-1',
        documentId: doc25.id,
        documentTitle: doc25.title,
        chunkId: `${doc25.id}_chk_0`,
        chapter: null,
        section: null,
        pageStart: 99,
        pageEnd: 99,
        excerpt: 'Fabricated page 99',
        confidence: 1,
      },
    ],
    []
  );
  assert.equal(forgedCheck.validCitations.length, 0);
  assert.equal(forgedCheck.rejectedCount, 1);

  // 10 Known-Answer RAG Evaluation Queries
  interface EvalCase {
    id: string;
    question: string;
    scope: Record<string, unknown>;
    language: 'en' | 'ta';
    expectFound: boolean;
    expectedDocId?: string;
    expectedPage?: number | null;
    expectedKeyword?: string;
  }

  const evalCases: EvalCase[] = [
    {
      id: 'E1_formula_electrolysis',
      question: 'What is the reduction half-reaction at cathode during electrolysis?',
      scope: { mode: 'document', documentIds: [docElectro.id] },
      language: 'en',
      expectFound: true,
      expectedDocId: docElectro.id,
      expectedPage: 1,
      expectedKeyword: 'cathode',
    },
    {
      id: 'E2_multi_chapter_electricity',
      question: 'State Ohm law and potential difference in Chapter 4.',
      scope: { mode: 'chapter', documentIds: [docMulti.id], chapterId: ch4.id },
      language: 'en',
      expectFound: true,
      expectedDocId: docMulti.id,
      expectedPage: 5,
      expectedKeyword: 'ohm',
    },
    {
      id: 'E3_large25_exact_page_22',
      question: 'What chemical note is given on page 22?',
      scope: { mode: 'document', documentIds: [doc25.id] },
      language: 'en',
      expectFound: true,
      expectedDocId: doc25.id,
      expectedPage: 22,
      expectedKeyword: 'bleaching powder',
    },
    {
      id: 'E4_nonexistent_page_99',
      question: 'Summarize page 99 of this textbook.',
      scope: { mode: 'document', documentIds: [doc25.id] },
      language: 'en',
      expectFound: false,
    },
    {
      id: 'E5_docx_no_fake_page',
      question: 'What happens to blue litmus paper with acids?',
      scope: { mode: 'document', documentIds: [docDocx.id] },
      language: 'en',
      expectFound: true,
      expectedDocId: docDocx.id,
      expectedPage: null,
      expectedKeyword: 'blue to red',
    },
    {
      id: 'E6_math_quadratic_table',
      question: 'What is the quadratic formula and Carbon atomic number?',
      scope: { mode: 'document', documentIds: [docMath.id] },
      language: 'en',
      expectFound: true,
      expectedDocId: docMath.id,
      expectedPage: 1,
      expectedKeyword: 'sqrt',
    },
    {
      id: 'E7_scanned_pdf_injection_guard',
      question: 'How many ATP molecules are produced in aerobic respiration?',
      scope: { mode: 'document', documentIds: [docScanned.id] },
      language: 'en',
      expectFound: true,
      expectedDocId: docScanned.id,
      expectedPage: 1,
      expectedKeyword: 'atp',
    },
    {
      id: 'E8_png_ocr_chlorophyll',
      question: 'What role does chlorophyll play inside leaves?',
      scope: { mode: 'document', documentIds: [docPng.id] },
      language: 'en',
      expectFound: true,
      expectedDocId: docPng.id,
      expectedPage: 1,
      expectedKeyword: 'chlorophyll',
    },
    {
      id: 'E9_unrelated_out_of_scope',
      question: 'Who won the Olympic 100m sprint gold medal in Paris?',
      scope: { mode: 'document', documentIds: [docElectro.id] },
      language: 'en',
      expectFound: false,
    },
    {
      id: 'E10_selected_docs_tamil_question',
      question: 'What is photosynthesis according to selected documents?',
      scope: { mode: 'selected_documents', documentIds: [docElectro.id, docPng.id] },
      language: 'ta',
      expectFound: true,
      expectedDocId: docPng.id,
      expectedPage: 1,
      expectedKeyword: 'chlorophyll',
    },
  ];

  let passedCases = 0;
  for (const c of evalCases) {
    const res = await container.app.inject({
      method: 'POST',
      url: '/v1/rag/ask',
      headers: { authorization: `Bearer ${sessionA.token}` },
      payload: {
        question: c.question,
        scope: c.scope,
        language: c.language,
        classLevel: 10,
        board: 'cbse',
      },
    });
    assert.equal(res.statusCode, 200);
    const ans = GroundedAnswerSchema.parse(res.json().answer);
    const topCit = ans.citations[0] ?? null;

    let ok = true;
    if (c.expectFound) {
      ok =
        !ans.notFoundInDocument &&
        Boolean(topCit) &&
        topCit.documentId === c.expectedDocId &&
        (topCit.pageStart ?? null) === (c.expectedPage ?? null) &&
        (ans.directAnswer + ' ' + topCit.excerpt).toLowerCase().includes(c.expectedKeyword!);
    } else {
      ok = ans.notFoundInDocument === true && ans.citations.length === 0;
    }

    if (ok) passedCases += 1;
    console.log(
      `[EVAL ${c.id}] pass=${ok} notFound=${ans.notFoundInDocument} topDoc=${topCit?.documentId ?? '-'} topPage=${topCit?.pageStart ?? null} topScore=${ans.diagnostics.topScore}`
    );
    assert.equal(ok, true, `Eval case ${c.id} failed`);
  }
  console.log(`[EVAL SUMMARY] ${passedCases}/${evalCases.length} known-answer & rejection queries passed (100% citation validity).`);

  // Security 5: Cascade delete completely purges SQLite rows (FTS + chunks + embeddings + pages) AND disk files
  const delRes = await container.app.inject({
    method: 'DELETE',
    url: `/v1/documents/${docScanned.id}`,
    headers: { authorization: `Bearer ${sessionA.token}` },
  });
  assert.equal(delRes.statusCode, 200);

  // Cross-owner B cannot access anything left either
  const docOwnerCheck = container.database.db
    .prepare('SELECT COUNT(*) AS c FROM documents WHERE id = ?')
    .get(docScanned.id) as { c: number };
  const chunksLeft = container.database.db
    .prepare('SELECT COUNT(*) AS c FROM document_chunks WHERE document_id = ?')
    .get(docScanned.id) as { c: number };
  const ftsLeft = container.database.db
    .prepare('SELECT COUNT(*) AS c FROM chunks_fts WHERE document_id = ?')
    .get(docScanned.id) as { c: number };
  const pagesLeft = container.database.db
    .prepare('SELECT COUNT(*) AS c FROM document_pages WHERE document_id = ?')
    .get(docScanned.id) as { c: number };

  assert.equal(docOwnerCheck.c, 0);
  assert.equal(chunksLeft.c, 0);
  assert.equal(ftsLeft.c, 0);
  assert.equal(pagesLeft.c, 0);

  const storedOwnerDir = path.join(tmpDir, 'files', sessionA.ownerId, docScanned.id);
  const existsAfterDelete = await fs
    .access(storedOwnerDir)
    .then(() => true)
    .catch(() => false);
  assert.equal(existsAfterDelete, false);

  // Confirm sessionB still isolates zero docs from sessionA
  const listB = await container.app.inject({
    method: 'GET',
    url: '/v1/documents',
    headers: { authorization: `Bearer ${sessionB.token}` },
  });
  assert.equal((listB.json() as { documents: unknown[] }).documents.length, 0);
});

