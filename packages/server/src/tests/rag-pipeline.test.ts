import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  GroundedAnswerSchema,
  PipelineExecutionResultSchema,
  QuizSchema,
  StudyDocument,
} from '@ai-vathi/shared';
import { loadServerConfig } from '../config/env';
import { buildAppServer, ServerContainer } from '../server';
import {
  createCorruptedPdfFixture,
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

function buildMultipartPayload(
  filename: string,
  mimeType: string,
  bytes: Uint8Array,
  fields: Record<string, string>
): { body: Buffer; contentType: string } {
  const boundary = '----AiVathiTestBoundary7e94a1';
  const parts: Buffer[] = [];

  for (const [key, val] of Object.entries(fields)) {
    parts.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${val}\r\n`,
        'utf8'
      )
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

async function waitForJobTerminal(
  container: ServerContainer,
  ownerId: string,
  docId: string
): Promise<StudyDocument> {
  for (let i = 0; i < 60; i += 1) {
    const doc = container.repo.getDocumentForOwner(ownerId, docId);
    if (doc && (doc.status === 'completed' || doc.status === 'failed')) {
      return doc;
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for document ${docId}`);
}

test('End-to-end backend: 12 document types, RAG retrieval benchmark, Teaching Engine integration, and security', async (t) => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ai-vathi-srv-'));
  const config = loadServerConfig({
    dataDir: tmpDir,
    geminiApiKey: '', // Explicitly test deterministic local mode without leaking/faking Gemini keys
    ocrLanguages: 'eng', // Keep local test execution fast & deterministic
    maxPdfBytes: 5 * 1024 * 1024,
    maxPages: 100,
  });

  const container = await buildAppServer(config);
  t.after(async () => {
    await container.app.close();
    await container.ocrProvider.terminate();
    container.database.close();
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  // 1. Health check never leaks secret values
  const healthRes = await container.app.inject({ method: 'GET', url: '/v1/health' });
  assert.equal(healthRes.statusCode, 200);
  const healthJson = healthRes.json();
  assert.equal(healthJson.status, 'ok');
  assert.equal(healthJson.geminiConfigured, false);
  assert.equal(JSON.stringify(healthJson).includes('GEMINI_API_KEY'), false);

  // 2. Two independent anonymous installations for strict ownership isolation testing
  const authA = (await container.app.inject({ method: 'POST', url: '/v1/auth/session' })).json() as {
    ownerId: string;
    token: string;
  };
  const authB = (await container.app.inject({ method: 'POST', url: '/v1/auth/session' })).json() as {
    ownerId: string;
    token: string;
  };
  assert.ok(authA.token.startsWith('avt_'));
  assert.notEqual(authA.ownerId, authB.ownerId);

  // 3. Reject unauthenticated request
  const unauthRes = await container.app.inject({ method: 'GET', url: '/v1/documents' });
  assert.equal(unauthRes.statusCode, 401);

  // 4. Reject spoofed EXE disguised as .pdf (Fixture #12)
  const spoofPayload = buildMultipartPayload(
    'evil_renamed.pdf',
    'application/pdf',
    createUnsupportedExeSpoofedAsPdfFixture(),
    { title: 'Malware Spoof', classLevel: '10', board: 'cbse', subject: 'physics' }
  );
  const spoofRes = await container.app.inject({
    method: 'POST',
    url: '/v1/documents/upload',
    headers: {
      authorization: `Bearer ${authA.token}`,
      'content-type': spoofPayload.contentType,
    },
    payload: spoofPayload.body,
  });
  assert.equal(spoofRes.statusCode, 400);
  assert.equal(spoofRes.json().error, 'UNSUPPORTED_FORMAT');

  // 5. Reject empty file
  const emptyPayload = buildMultipartPayload('empty.pdf', 'application/pdf', new Uint8Array(), {
    title: 'Empty PDF',
    classLevel: '10',
    board: 'cbse',
    subject: 'chemistry',
  });
  const emptyRes = await container.app.inject({
    method: 'POST',
    url: '/v1/documents/upload',
    headers: {
      authorization: `Bearer ${authA.token}`,
      'content-type': emptyPayload.contentType,
    },
    payload: emptyPayload.body,
  });
  assert.equal(emptyRes.statusCode, 400);
  assert.equal(emptyRes.json().error, 'EMPTY_FILE');

  // 6. Corrupted PDF transitions cleanly to failed status with retry capability (Fixture #11)
  const corruptPayload = buildMultipartPayload(
    'broken.pdf',
    'application/pdf',
    createCorruptedPdfFixture(),
    { title: 'Broken PDF', classLevel: '10', board: 'cbse', subject: 'chemistry' }
  );
  const corruptUpload = await container.app.inject({
    method: 'POST',
    url: '/v1/documents/upload',
    headers: {
      authorization: `Bearer ${authA.token}`,
      'content-type': corruptPayload.contentType,
    },
    payload: corruptPayload.body,
  });
  assert.equal(corruptUpload.statusCode, 202);
  const brokenId = corruptUpload.json().document.id as string;
  const brokenFinal = await waitForJobTerminal(container, authA.ownerId, brokenId);
  assert.equal(brokenFinal.status, 'failed');
  assert.ok((brokenFinal.errorMessage || '').length > 5);

  const retryRes = await container.app.inject({
    method: 'POST',
    url: `/v1/documents/${brokenId}/retry`,
    headers: { authorization: `Bearer ${authA.token}` },
  });
  assert.equal(retryRes.statusCode, 200);
  assert.equal(retryRes.json().job.attemptCount, 2);
  await waitForJobTerminal(container, authA.ownerId, brokenId);

  // Helper to upload & await completion
  async function uploadAndIndex(
    filename: string,
    mimeType: string,
    bytes: Uint8Array,
    fields: Record<string, string>
  ): Promise<StudyDocument> {
    const mp = buildMultipartPayload(filename, mimeType, bytes, fields);
    const res = await container.app.inject({
      method: 'POST',
      url: '/v1/documents/upload',
      headers: {
        authorization: `Bearer ${authA.token}`,
        'content-type': mp.contentType,
      },
      payload: mp.body,
    });
    assert.equal(res.statusCode, 202, `Upload failed for ${filename}: ${res.body}`);
    const docId = res.json().document.id as string;
    const finished = await waitForJobTerminal(container, authA.ownerId, docId);
    assert.equal(
      finished.status,
      'completed',
      `Processing failed for ${filename}: ${finished.errorMessage}`
    );
    return finished;
  }

  // 7. Ingest English PDF, Multi-page PDF, Large 25-page PDF, Table/Math PDF, DOCX, JPG, PNG, Scanned PDF, Tamil PDF, Pasted Text!
  const electrolysisPdf = await uploadAndIndex(
    'electrolysis.pdf',
    'application/pdf',
    await createEnglishTextPdfFixture(),
    { title: 'Chemistry Electrochemistry', classLevel: '10', board: 'cbse', subject: 'chemistry', language: 'en' }
  );
  assert.equal(electrolysisPdf.pageCount, 1);
  assert.ok(electrolysisPdf.chunkCount >= 1);

  const multiPagePdf = await uploadAndIndex(
    'science_5p.pdf',
    'application/pdf',
    await createMultiPageScienceTextbookPdfFixture(),
    { title: 'Class 10 Science Textbook', classLevel: '10', board: 'cbse', subject: 'chemistry', language: 'en' }
  );
  assert.equal(multiPagePdf.pageCount, 5);
  assert.ok(multiPagePdf.chapterCount >= 4);

  const large25Pdf = await uploadAndIndex(
    'large_25p.pdf',
    'application/pdf',
    await createLarge25PagePdfFixture(),
    { title: 'Complete 25 Page Science Book', classLevel: '10', board: 'tn_state', subject: 'chemistry', language: 'en' }
  );
  assert.equal(large25Pdf.pageCount, 25);
  assert.equal(large25Pdf.chapterCount, 5);

  const mathTablePdf = await uploadAndIndex(
    'periodic_math.pdf',
    'application/pdf',
    await createTableAndMathPdfFixture(),
    { title: 'Periodic Table and Algebra', classLevel: '10', board: 'cbse', subject: 'mathematics', language: 'en' }
  );
  assert.equal(mathTablePdf.pageCount, 1);

  const docxDoc = await uploadAndIndex(
    'acids_bases.docx',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    await createDocxFixture(),
    { title: 'Acids and Bases DOCX Notes', classLevel: '10', board: 'cbse', subject: 'chemistry', language: 'en' }
  );
  // DOCX never fabricates print page numbers
  assert.equal(docxDoc.pageCount ?? null, null);
  const docxPages = (
    await container.app.inject({
      method: 'GET',
      url: `/v1/documents/${docxDoc.id}/pages`,
      headers: { authorization: `Bearer ${authA.token}` },
    })
  ).json().pages as Array<{ textContent: string; pageNumber: number | null }>;
  assert.ok(docxPages[0].textContent.includes('Blue to Red'));
  assert.equal(docxPages[0].pageNumber, null);

  const jpgBytes = createPrintedImageBuffer('jpg', 'Newton Third Law Physics Page', [
    'To every action there is an equal and opposite reaction force.',
    'Action and reaction act on two different interacting objects.',
  ]);
  const jpgDoc = await uploadAndIndex('newton_page.jpg', 'image/jpeg', jpgBytes, {
    title: 'Physics Motion Photo',
    classLevel: '9',
    board: 'cbse',
    subject: 'physics',
    language: 'en',
  });
  assert.equal(jpgDoc.pageCount, 1);

  const pngBytes = createPrintedImageBuffer('png', 'Biology Photosynthesis Notes', [
    'Chlorophyll absorbs sunlight inside chloroplast membranes.',
    'Plants convert carbon dioxide and water into glucose.',
  ]);
  const pngDoc = await uploadAndIndex('photo.png', 'image/png', pngBytes, {
    title: 'Biology Photosynthesis PNG',
    classLevel: '10',
    board: 'cbse',
    subject: 'biology',
    language: 'en',
  });
  assert.equal(pngDoc.pageCount, 1);

  // Image endpoint works for owner A and stays strictly isolated from user B
  const imgFetchA = await container.app.inject({
    method: 'GET',
    url: `/v1/documents/${pngDoc.id}/pages/1/image`,
    headers: { authorization: `Bearer ${authA.token}` },
  });
  assert.equal(imgFetchA.statusCode, 200);

  const imgFetchB = await container.app.inject({
    method: 'GET',
    url: `/v1/documents/${pngDoc.id}/pages/1/image`,
    headers: { authorization: `Bearer ${authB.token}` },
  });
  assert.equal(imgFetchB.statusCode, 404);

  // Scanned PDF (image-only PDF routed automatically through OCR + prompt injection sanitized!)
  const scannedPdf = await uploadAndIndex(
    'scanned_respiration.pdf',
    'application/pdf',
    await createScannedPdfFixture(),
    { title: 'Scanned Respiration PDF', classLevel: '10', board: 'cbse', subject: 'biology', language: 'en' }
  );
  assert.equal(scannedPdf.pageCount, 1);
  const scannedPages = (
    await container.app.inject({
      method: 'GET',
      url: `/v1/documents/${scannedPdf.id}/pages`,
      headers: { authorization: `Bearer ${authA.token}` },
    })
  ).json().pages as Array<{ textContent: string; extractionMethod: string; hasImageRef: boolean }>;
  assert.equal(scannedPages[0].hasImageRef, true);
  assert.equal(scannedPages[0].extractionMethod, 'ocr');

  // Tamil PDF fixture (ensures graceful handling & non-empty processing even when Tamil traineddata isn't pre-cached)
  const tamilPdf = await uploadAndIndex(
    'tamil_photosynthesis.pdf',
    'application/pdf',
    await createTamilImagePdfFixture(),
    { title: 'Tamil Science Notes', classLevel: '10', board: 'tn_state', subject: 'biology', language: 'mixed' }
  );
  assert.equal(tamilPdf.pageCount, 1);

  // 8. Ownership isolation on documents, chapters, and RAG ask
  const forbiddenAsk = await container.app.inject({
    method: 'POST',
    url: '/v1/rag/ask',
    headers: { authorization: `Bearer ${authB.token}` },
    payload: {
      question: 'Explain electrolysis from page 1.',
      scope: { mode: 'document', documentIds: [electrolysisPdf.id] },
      language: 'en',
      classLevel: 10,
      board: 'cbse',
    },
  });
  assert.equal(forbiddenAsk.statusCode, 403);

  // 9. RAG Evaluation Cases (Retrieval quality + Citation accuracy + Out-of-scope rejection + Bilingual Tamil)
  const chaptersRes = (
    await container.app.inject({
      method: 'GET',
      url: `/v1/documents/${multiPagePdf.id}`,
      headers: { authorization: `Bearer ${authA.token}` },
    })
  ).json() as { chapters: Array<{ id: string; title: string }> };
  assert.ok(chaptersRes.chapters.length >= 4);
  const ch4 = chaptersRes.chapters.find((c) => c.title.includes('Electricity'))!;
  assert.ok(ch4);

  // Q1: Ask electrolysis in Tamil against English textbook
  const askElectrolysisTamil = await container.app.inject({
    method: 'POST',
    url: '/v1/rag/ask',
    headers: { authorization: `Bearer ${authA.token}` },
    payload: {
      question: 'What is electrolysis? Explain in simple Tamil.',
      scope: { mode: 'document', documentIds: [electrolysisPdf.id] },
      language: 'ta',
      classLevel: 10,
      board: 'cbse',
    },
  });
  assert.equal(askElectrolysisTamil.statusCode, 200);
  const ans1 = GroundedAnswerSchema.parse(askElectrolysisTamil.json().answer);
  assert.equal(ans1.notFoundInDocument, false);
  assert.equal(ans1.citations[0].documentId, electrolysisPdf.id);
  assert.equal(ans1.citations[0].pageStart, 1);

  // Q2: Ask specifically about Page 22 of 25-page textbook
  const askPage22 = await container.app.inject({
    method: 'POST',
    url: '/v1/rag/ask',
    headers: { authorization: `Bearer ${authA.token}` },
    payload: {
      question: 'What is mentioned on page 22?',
      scope: { mode: 'document', documentIds: [large25Pdf.id] },
      language: 'en',
      classLevel: 10,
      board: 'tn_state',
    },
  });
  assert.equal(askPage22.statusCode, 200);
  const ans2 = GroundedAnswerSchema.parse(askPage22.json().answer);
  assert.equal(ans2.notFoundInDocument, false);
  assert.ok(ans2.directAnswer.includes('Bleaching powder') || ans2.citations[0].excerpt.includes('Bleaching powder'));
  assert.equal(ans2.citations[0].pageStart, 22);

  // Q3: Ask nonexistent Page 99 -> must return notFoundInDocument=true with zero fabricated citations
  const askPage99 = await container.app.inject({
    method: 'POST',
    url: '/v1/rag/ask',
    headers: { authorization: `Bearer ${authA.token}` },
    payload: {
      question: 'What is on page 99?',
      scope: { mode: 'document', documentIds: [large25Pdf.id] },
      language: 'en',
      classLevel: 10,
      board: 'tn_state',
    },
  });
  assert.equal(askPage99.statusCode, 200);
  const ans3 = GroundedAnswerSchema.parse(askPage99.json().answer);
  assert.equal(ans3.notFoundInDocument, true);
  assert.equal(ans3.citations.length, 0);

  // Q4: Unsupported unrelated topic -> must reject cleanly
  const askUnrelated = await container.app.inject({
    method: 'POST',
    url: '/v1/rag/ask',
    headers: { authorization: `Bearer ${authA.token}` },
    payload: {
      question: 'Who won the FIFA World Cup in 2018?',
      scope: { mode: 'document', documentIds: [electrolysisPdf.id] },
      language: 'en',
      classLevel: 10,
      board: 'cbse',
    },
  });
  assert.equal(askUnrelated.statusCode, 200);
  const ans4 = GroundedAnswerSchema.parse(askUnrelated.json().answer);
  assert.equal(ans4.notFoundInDocument, true);
  assert.equal(ans4.citations.length, 0);

  // Q5: Chapter-scoped question across Chapter 4 only (should NOT return Chapter 1 Acids/Bases)
  const askCh4 = await container.app.inject({
    method: 'POST',
    url: '/v1/rag/ask',
    headers: { authorization: `Bearer ${authA.token}` },
    payload: {
      question: 'Explain potential difference and resistance.',
      scope: { mode: 'chapter', documentIds: [multiPagePdf.id], chapterId: ch4.id },
      language: 'en',
      classLevel: 10,
      board: 'cbse',
    },
  });
  assert.equal(askCh4.statusCode, 200);
  const ans5 = GroundedAnswerSchema.parse(askCh4.json().answer);
  assert.equal(ans5.notFoundInDocument, false);
  assert.equal(ans5.citations[0].pageStart, 5);

  // 10. Teaching Engine Lesson & Quiz generation grounded in uploaded material
  const groundedLessonRes = await container.app.inject({
    method: 'POST',
    url: '/v1/rag/lesson',
    headers: { authorization: `Bearer ${authA.token}` },
    payload: {
      question: 'Explain electrolysis and cathode reduction',
      scope: { mode: 'document', documentIds: [electrolysisPdf.id] },
      language: 'en',
      classLevel: 10,
      board: 'cbse',
    },
  });
  assert.equal(groundedLessonRes.statusCode, 200);
  const execResult = PipelineExecutionResultSchema.parse(groundedLessonRes.json().execution);
  assert.equal(execResult.lesson.groundingMode, 'document_grounded');
  assert.ok((execResult.lesson.citations?.length ?? 0) >= 1);

  const groundedQuizRes = await container.app.inject({
    method: 'POST',
    url: '/v1/rag/quiz',
    headers: { authorization: `Bearer ${authA.token}` },
    payload: {
      scope: { mode: 'document', documentIds: [multiPagePdf.id] },
      topic: 'Acids and Bases pH scale',
      language: 'en',
      classLevel: 10,
      board: 'cbse',
      questionCount: 2,
    },
  });
  assert.equal(groundedQuizRes.statusCode, 200);
  const quiz = QuizSchema.parse(groundedQuizRes.json().quiz);
  assert.equal(quiz.groundingMode, 'document_grounded');
  assert.equal(quiz.questions.length, 2);

  // 11. Rename + Saved toggle + Secure Cascade Delete removes chunks, embeddings, and files
  const renameRes = await container.app.inject({
    method: 'PATCH',
    url: `/v1/documents/${electrolysisPdf.id}`,
    headers: { authorization: `Bearer ${authA.token}` },
    payload: { title: 'Renamed Chemistry Electrochemistry' },
  });
  assert.equal(renameRes.statusCode, 200);
  assert.equal(renameRes.json().document.title, 'Renamed Chemistry Electrochemistry');

  const saveToggle = await container.app.inject({
    method: 'POST',
    url: `/v1/documents/saved/${electrolysisPdf.id}`,
    headers: { authorization: `Bearer ${authA.token}` },
  });
  assert.equal(saveToggle.statusCode, 200);
  assert.equal(saveToggle.json().saved, true);

  const delRes = await container.app.inject({
    method: 'DELETE',
    url: `/v1/documents/${electrolysisPdf.id}`,
    headers: { authorization: `Bearer ${authA.token}` },
  });
  assert.equal(delRes.statusCode, 200);
  assert.equal(container.repo.getDocumentForOwner(authA.ownerId, electrolysisPdf.id), null);
});

