/** Verziózott sémalépések. Meglévő lépést ne módosíts, mindig újat vegyél fel a végére. */
export const migrations: { id: number; sql: string }[] = [
  {
    id: 1,
    sql: `
CREATE TABLE settings (key text PRIMARY KEY, value jsonb NOT NULL);

CREATE TABLE packages (
  id text PRIMARY KEY,
  name text NOT NULL,
  price integer CHECK (price >= 0),
  duration_min integer NOT NULL CHECK (duration_min BETWEEN 15 AND 1440),
  contents jsonb NOT NULL DEFAULT '[]',
  suits text NOT NULL DEFAULT '',
  duration_sample boolean NOT NULL DEFAULT true,
  active boolean NOT NULL DEFAULT true,
  sort integer NOT NULL DEFAULT 0
);

CREATE TABLE sizes (
  id text PRIMARY KEY, label text NOT NULL, examples text NOT NULL DEFAULT '',
  extra_price integer NOT NULL DEFAULT 0 CHECK (extra_price >= 0),
  extra_min integer NOT NULL DEFAULT 0 CHECK (extra_min >= 0),
  sample boolean NOT NULL DEFAULT true, sort integer NOT NULL DEFAULT 0
);

CREATE TABLE extras (
  id text PRIMARY KEY, label text NOT NULL, hint text NOT NULL DEFAULT '',
  extra_min integer NOT NULL DEFAULT 0 CHECK (extra_min >= 0),
  sample boolean NOT NULL DEFAULT true, sort integer NOT NULL DEFAULT 0
);

CREATE TABLE opening_hours (
  weekday integer PRIMARY KEY CHECK (weekday BETWEEN 1 AND 7),
  open_min integer CHECK (open_min BETWEEN 0 AND 1439),
  close_min integer CHECK (close_min BETWEEN 1 AND 1440),
  CHECK ((open_min IS NULL) = (close_min IS NULL)),
  CHECK (open_min IS NULL OR close_min > open_min)
);

CREATE TABLE closed_days (day date PRIMARY KEY, reason text NOT NULL DEFAULT '');

CREATE TABLE bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','declined','cancelled')),
  source text NOT NULL DEFAULT 'web' CHECK (source IN ('web','admin')),
  package_id text NOT NULL, package_name text NOT NULL,
  size_id text NOT NULL, size_label text NOT NULL,
  extras jsonb NOT NULL DEFAULT '[]',
  car text NOT NULL,
  price integer,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  blocks_until timestamptz NOT NULL,
  name text NOT NULL, phone text NOT NULL, email text,
  note text NOT NULL DEFAULT '', admin_note text NOT NULL DEFAULT '',
  consent_at timestamptz,
  seq integer NOT NULL DEFAULT 0,
  reminder_sent_at timestamptz,
  CHECK (ends_at > starts_at AND blocks_until >= ends_at),
  -- Két élő foglalás (függő vagy visszaigazolt) sávja nem fedheti egymást.
  -- Ezt a Postgres tartja be, akkor is, ha két kérés egyszerre érkezik.
  CONSTRAINT bookings_no_overlap EXCLUDE USING gist (tstzrange(starts_at, blocks_until) WITH &&)
    WHERE (status IN ('pending','confirmed'))
);
CREATE INDEX bookings_starts ON bookings (starts_at);

CREATE TABLE booking_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  data bytea NOT NULL, sort integer NOT NULL DEFAULT 0
);

CREATE TABLE callbacks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  name text NOT NULL, phone text NOT NULL, note text NOT NULL DEFAULT '',
  done boolean NOT NULL DEFAULT false
);

CREATE TABLE works (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE, title text NOT NULL, car text NOT NULL DEFAULT '',
  kind text NOT NULL CHECK (kind IN ('belso','kulso','polirozas')),
  package_id text REFERENCES packages(id) ON DELETE SET NULL,
  brand text NOT NULL DEFAULT 'mv' CHECK (brand IN ('mv','tars')),
  problem text NOT NULL DEFAULT '', done text NOT NULL DEFAULT '', video_url text,
  sample boolean NOT NULL DEFAULT true, featured boolean NOT NULL DEFAULT false,
  published boolean NOT NULL DEFAULT true, sort integer NOT NULL DEFAULT 0
);

CREATE TABLE media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  work_id uuid NOT NULL REFERENCES works(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('elotte','utana','reszlet')),
  alt text NOT NULL DEFAULT '', width integer NOT NULL, height integer NOT NULL,
  data bytea NOT NULL, sort integer NOT NULL DEFAULT 0
);
CREATE INDEX media_work ON media (work_id, sort);

CREATE TABLE rate_events (key text NOT NULL, at timestamptz NOT NULL DEFAULT now());
CREATE INDEX rate_events_key ON rate_events (key, at);

CREATE TABLE mail_log (
  id bigserial PRIMARY KEY, at timestamptz NOT NULL DEFAULT now(),
  booking_id uuid REFERENCES bookings(id) ON DELETE SET NULL,
  kind text NOT NULL, recipient text NOT NULL, subject text NOT NULL, error text
);
`,
  },
  // A kép nem valódi állapotot mutat (például utólag került rá a kosz): a felirat ezt kiírja.
  { id: 2, sql: "ALTER TABLE media ADD COLUMN illustration boolean NOT NULL DEFAULT false" },
];
