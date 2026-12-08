-- Second operator: a project can be run by two operators, and shows on both "My clients"
-- dashboards. operator_id stays the main operator; this adds an optional second one.
-- Safe to run more than once. The app works without it until a second operator is first used.

DO $$
DECLARE id_type TEXT;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = current_schema() AND table_name = 'clients' AND column_name = 'second_operator_id'
  ) THEN
    -- Same type as users.id, whatever that is in this project
    SELECT format_type(a.atttypid, a.atttypmod) INTO id_type
    FROM pg_attribute a
    WHERE a.attrelid = 'users'::regclass AND a.attname = 'id';

    EXECUTE format(
      'ALTER TABLE clients ADD COLUMN second_operator_id %s REFERENCES users(id) ON DELETE SET NULL',
      id_type
    );
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_clients_second_operator_id ON clients(second_operator_id);
