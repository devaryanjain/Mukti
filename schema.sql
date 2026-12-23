CREATE TABLE IF NOT EXISTS branches(name TEXT PRIMARY KEY COLLATE NOCASE);
CREATE TABLE IF NOT EXISTS resources(id INTEGER PRIMARY KEY,name TEXT,kind TEXT,location TEXT REFERENCES branches,state TEXT DEFAULT 'available', UNIQUE(name,location,kind));
CREATE TABLE IF NOT EXISTS users(username TEXT PRIMARY KEY,password TEXT,role TEXT,location TEXT REFERENCES branches,resource_id INTEGER UNIQUE REFERENCES resources);
CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,username TEXT REFERENCES users,expires REAL);
CREATE TABLE IF NOT EXISTS requests(id INTEGER PRIMARY KEY,token TEXT UNIQUE,text TEXT,phone TEXT,service TEXT,location TEXT REFERENCES branches,blood_group TEXT,status TEXT DEFAULT 'submitted',created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS history(id INTEGER PRIMARY KEY,request_id INTEGER REFERENCES requests,status TEXT,note TEXT,actor TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS assignments(request_id INTEGER REFERENCES requests,resource_id INTEGER REFERENCES resources,released INTEGER DEFAULT 0,PRIMARY KEY(request_id,resource_id));
CREATE UNIQUE INDEX IF NOT EXISTS occupied ON assignments(resource_id) WHERE released=0;
CREATE TABLE IF NOT EXISTS registrations(id INTEGER PRIMARY KEY,kind TEXT,name TEXT,phone TEXT,location TEXT REFERENCES branches,blood_group TEXT,verified INTEGER DEFAULT 0,created TEXT DEFAULT CURRENT_TIMESTAMP, UNIQUE(kind,phone));
CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,actor TEXT,action TEXT,subject TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS donor_pauses(id INTEGER PRIMARY KEY REFERENCES registrations);
CREATE TABLE IF NOT EXISTS contributions(id INTEGER PRIMARY KEY,member INTEGER REFERENCES registrations,rupees INTEGER,renewal TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS plots(id INTEGER PRIMARY KEY,location TEXT REFERENCES branches,site TEXT,planted INTEGER,volunteer INTEGER REFERENCES resources,created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS inspections(id INTEGER PRIMARY KEY,plot INTEGER REFERENCES plots,living INTEGER,note TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS events ON history(request_id);

CREATE TABLE IF NOT EXISTS participant_details(
 registration INTEGER PRIMARY KEY REFERENCES registrations,
 skills TEXT NOT NULL DEFAULT '',
 last_donation TEXT,
 control_hash TEXT UNIQUE,
 withdrawn TEXT
);
-- Phase 3 backward-compatible tables
CREATE TABLE IF NOT EXISTS historical_stats(
  id INTEGER PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  label_en TEXT NOT NULL,
  label_hi TEXT NOT NULL,
  value_text TEXT NOT NULL,
  numeric_hint INTEGER DEFAULT 0,
  reporting_period TEXT DEFAULT '',
  source_note TEXT DEFAULT '',
  verified INTEGER DEFAULT 0,
  published INTEGER DEFAULT 0,
  sort_order INTEGER DEFAULT 0,
  updated_by TEXT DEFAULT '',
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cms_content(
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  title_en TEXT NOT NULL,
  title_hi TEXT NOT NULL,
  body_en TEXT DEFAULT '',
  body_hi TEXT DEFAULT '',
  meta_json TEXT DEFAULT '{}',
  status TEXT DEFAULT 'draft',
  sort_order INTEGER DEFAULT 0,
  updated_by TEXT DEFAULT '',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cms_media(
  id INTEGER PRIMARY KEY,
  filename TEXT NOT NULL,
  stored_name TEXT UNIQUE NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  sha256 TEXT NOT NULL,
  category TEXT DEFAULT 'general',
  title_en TEXT DEFAULT '',
  title_hi TEXT DEFAULT '',
  alt_en TEXT DEFAULT '',
  alt_hi TEXT DEFAULT '',
  is_public INTEGER DEFAULT 0,
  approved INTEGER DEFAULT 0,
  owner_kind TEXT DEFAULT 'cms',
  owner_id INTEGER,
  uploaded_by TEXT DEFAULT '',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS member_categories(
  id INTEGER PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name_en TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  description_en TEXT DEFAULT '',
  description_hi TEXT DEFAULT '',
  duration_months INTEGER DEFAULT 12,
  annual_fee INTEGER DEFAULT 0,
  fee_configured INTEGER DEFAULT 0,
  active INTEGER DEFAULT 1,
  sort_order INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS members(
  id INTEGER PRIMARY KEY,
  member_code TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  email TEXT DEFAULT '',
  password TEXT NOT NULL,
  address TEXT DEFAULT '',
  city TEXT DEFAULT '',
  branch TEXT NOT NULL REFERENCES branches,
  occupation TEXT DEFAULT '',
  category_id INTEGER NOT NULL REFERENCES member_categories,
  interests TEXT DEFAULT '',
  introduced_by TEXT DEFAULT '',
  photo_media_id INTEGER REFERENCES cms_media,
  consent INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'applied',
  valid_from TEXT DEFAULT '',
  valid_until TEXT DEFAULT '',
  card_token_hash TEXT UNIQUE NOT NULL,
  card_token_preview TEXT DEFAULT '',
  staff_note TEXT DEFAULT '',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS member_sessions(
  hash TEXT PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES members,
  expires REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS member_payments(
  id INTEGER PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES members,
  amount INTEGER NOT NULL,
  period_label TEXT DEFAULT '',
  txn_ref TEXT NOT NULL,
  receipt_media_id INTEGER REFERENCES cms_media,
  status TEXT NOT NULL DEFAULT 'pending',
  note TEXT DEFAULT '',
  verified_by TEXT DEFAULT '',
  verified_at TEXT DEFAULT '',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_member_payments_txn ON member_payments(txn_ref);
CREATE INDEX IF NOT EXISTS idx_member_payments_member ON member_payments(member_id);

CREATE TABLE IF NOT EXISTS member_notifications(
  id INTEGER PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES members,
  title_en TEXT NOT NULL,
  title_hi TEXT NOT NULL,
  body_en TEXT DEFAULT '',
  body_hi TEXT DEFAULT '',
  kind TEXT DEFAULT 'info',
  is_read INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS import_batches(
  id INTEGER PRIMARY KEY,
  source_kind TEXT NOT NULL,
  filename TEXT NOT NULL,
  total_rows INTEGER DEFAULT 0,
  valid_rows INTEGER DEFAULT 0,
  duplicate_rows INTEGER DEFAULT 0,
  invalid_rows INTEGER DEFAULT 0,
  imported_rows INTEGER DEFAULT 0,
  status TEXT DEFAULT 'preview',
  summary_json TEXT DEFAULT '{}',
  actor TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS import_rows(
  id INTEGER PRIMARY KEY,
  batch_id INTEGER NOT NULL REFERENCES import_batches,
  row_number INTEGER NOT NULL,
  service TEXT NOT NULL,
  location TEXT NOT NULL,
  phone TEXT DEFAULT '',
  description TEXT DEFAULT '',
  status TEXT DEFAULT 'imported',
  external_ref TEXT DEFAULT '',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS external_sync_config(
  key TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  sheet_id TEXT DEFAULT '',
  enabled INTEGER DEFAULT 0,
  last_status TEXT DEFAULT 'unconfigured',
  last_checked TEXT DEFAULT '',
  updated_by TEXT DEFAULT ''
);
CREATE TABLE IF NOT EXISTS attachments(id INTEGER PRIMARY KEY, jpeg BLOB NOT NULL);
CREATE TABLE IF NOT EXISTS member_history(id INTEGER PRIMARY KEY, member INTEGER REFERENCES members, event TEXT NOT NULL, created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS renewal_queue(member INTEGER PRIMARY KEY REFERENCES members);
CREATE UNIQUE INDEX IF NOT EXISTS import_reference ON import_rows(service,external_ref) WHERE external_ref <> '';
INSERT OR IGNORE INTO member_categories(slug,name_en,name_hi) VALUES('general','General','सामान्य');
CREATE TABLE IF NOT EXISTS album_entries(
 entry_id INTEGER PRIMARY KEY REFERENCES cms_content,
 album_id INTEGER NOT NULL REFERENCES cms_content,
 CHECK(entry_id<>album_id)
);
CREATE VIEW IF NOT EXISTS public_posts AS
 SELECT c.*,a.album_id FROM cms_content c
 LEFT JOIN album_entries a ON a.entry_id=c.id
 LEFT JOIN cms_content parent ON parent.id=a.album_id
 WHERE c.status='published' AND (a.album_id IS NULL OR
  (parent.status='published' AND parent.kind='Album'));
