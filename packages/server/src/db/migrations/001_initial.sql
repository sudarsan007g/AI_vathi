-- AI Vathi Stage 2 Initial Schema (SQLite + FTS5)
-- Portable relational structure designed for parity with PostgreSQL + pgvector in production.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  applied_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS installations (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  class_level INTEGER,
  board TEXT,
  language TEXT NOT NULL DEFAULT 'en',
  created_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES installations(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  original_filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  document_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  file_hash TEXT NOT NULL,
  storage_key TEXT NOT NULL,
  class_level INTEGER NOT NULL,
  board TEXT NOT NULL,
  subject TEXT NOT NULL,
  language TEXT NOT NULL,
  chapter_label TEXT,
  status TEXT NOT NULL,
  progress_pct INTEGER NOT NULL DEFAULT 0,
  page_count INTEGER,
  chapter_count INTEGER NOT NULL DEFAULT 0,
  chunk_count INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  warnings_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  last_opened_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_documents_owner_updated ON documents(owner_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_documents_owner_hash ON documents(owner_id, file_hash);
CREATE INDEX IF NOT EXISTS idx_documents_owner_subject ON documents(owner_id, subject);

CREATE TABLE IF NOT EXISTS processing_jobs (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL REFERENCES installations(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  progress_pct INTEGER NOT NULL DEFAULT 0,
  processed_pages INTEGER NOT NULL DEFAULT 0,
  total_pages INTEGER,
  attempt_count INTEGER NOT NULL DEFAULT 1,
  last_error TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_jobs_document ON processing_jobs(document_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS document_chapters (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  chapter_order INTEGER NOT NULL,
  title TEXT NOT NULL,
  page_start INTEGER,
  page_end INTEGER
);

CREATE INDEX IF NOT EXISTS idx_chapters_doc ON document_chapters(document_id, chapter_order);

CREATE TABLE IF NOT EXISTS document_pages (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  page_number INTEGER,
  sequence_order INTEGER NOT NULL,
  chapter_id TEXT REFERENCES document_chapters(id) ON DELETE SET NULL,
  chapter_title TEXT,
  section_heading TEXT,
  text_content TEXT NOT NULL,
  extraction_method TEXT NOT NULL,
  confidence REAL NOT NULL,
  has_image_ref INTEGER NOT NULL DEFAULT 0,
  image_storage_key TEXT,
  warnings_json TEXT NOT NULL DEFAULT '[]'
);

CREATE INDEX IF NOT EXISTS idx_pages_doc_seq ON document_pages(document_id, sequence_order);
CREATE INDEX IF NOT EXISTS idx_pages_doc_num ON document_pages(document_id, page_number);

CREATE TABLE IF NOT EXISTS document_chunks (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL REFERENCES installations(id) ON DELETE CASCADE,
  chunk_index INTEGER NOT NULL,
  chapter_id TEXT REFERENCES document_chapters(id) ON DELETE SET NULL,
  chapter_title TEXT,
  section_heading TEXT,
  page_start INTEGER,
  page_end INTEGER,
  source_type TEXT NOT NULL,
  extraction_method TEXT NOT NULL,
  confidence REAL NOT NULL,
  content TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  token_estimate INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_chunks_doc ON document_chunks(document_id, chunk_index);
CREATE INDEX IF NOT EXISTS idx_chunks_owner ON document_chunks(owner_id, document_id);
CREATE INDEX IF NOT EXISTS idx_chunks_chapter ON document_chunks(document_id, chapter_id);

CREATE VIRTUAL TABLE IF NOT EXISTS chunks_fts USING fts5(
  chunk_id UNINDEXED,
  document_id UNINDEXED,
  owner_id UNINDEXED,
  chapter_title,
  section_heading,
  content
);

CREATE TABLE IF NOT EXISTS chunk_embeddings (
  chunk_id TEXT PRIMARY KEY REFERENCES document_chunks(id) ON DELETE CASCADE,
  document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL REFERENCES installations(id) ON DELETE CASCADE,
  model_version TEXT NOT NULL,
  dimensions INTEGER NOT NULL,
  is_real_semantic INTEGER NOT NULL DEFAULT 0,
  vector_blob BLOB NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_embeddings_owner_doc ON chunk_embeddings(owner_id, document_id, model_version);

CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES installations(id) ON DELETE CASCADE,
  scope_json TEXT NOT NULL,
  title TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL REFERENCES installations(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  structured_json TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS retrieval_logs (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES installations(id) ON DELETE CASCADE,
  query_text TEXT NOT NULL,
  scope_json TEXT NOT NULL,
  diagnostics_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS citations (
  id TEXT PRIMARY KEY,
  message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  chunk_id TEXT NOT NULL REFERENCES document_chunks(id) ON DELETE CASCADE,
  page_start INTEGER,
  page_end INTEGER,
  chapter TEXT,
  excerpt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS saved_materials (
  owner_id TEXT NOT NULL REFERENCES installations(id) ON DELETE CASCADE,
  document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  saved_at TEXT NOT NULL,
  PRIMARY KEY (owner_id, document_id)
);

CREATE TABLE IF NOT EXISTS quiz_attempts (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES installations(id) ON DELETE CASCADE,
  document_id TEXT REFERENCES documents(id) ON DELETE SET NULL,
  topic TEXT NOT NULL,
  score INTEGER NOT NULL,
  total INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS processing_errors (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  stage TEXT NOT NULL,
  error_message TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS usage_logs (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES installations(id) ON DELETE CASCADE,
  operation TEXT NOT NULL,
  model_name TEXT,
  estimated_tokens INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

