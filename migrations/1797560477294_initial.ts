import type { MigrationBuilder } from 'node-pg-migrate';

export function up(pgm: MigrationBuilder): void {
  pgm.sql(`
    CREATE TABLE endpoints (
      id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      url         text NOT NULL,
      event_types text[] NOT NULL,
      created_at  timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE events (
      id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      type       text NOT NULL,
      payload    jsonb NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE deliveries (
      id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      event_id      uuid NOT NULL REFERENCES events (id),
      endpoint_id   uuid NOT NULL REFERENCES endpoints (id),
      status        text NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'delivered', 'failed')),
      attempt_count integer NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
      created_at    timestamptz NOT NULL DEFAULT now(),
      UNIQUE (event_id, endpoint_id)
    );
  `);
}

export function down(pgm: MigrationBuilder): void {
  pgm.sql('DROP TABLE deliveries, events, endpoints;');
}
