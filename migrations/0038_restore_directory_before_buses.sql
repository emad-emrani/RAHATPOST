-- 0038_restore_directory_before_buses.sql
-- Deduplicate home sections and place directory before buses in live Neon Postgres.
update site_settings
set data = jsonb_set(
  data,
  '{home}',
  '[{"id":"weather","visible":true},{"id":"slider","visible":true},{"id":"search","visible":true},{"id":"tiles","visible":true},{"id":"quicklinks","visible":true},{"id":"news","visible":true},{"id":"matches","visible":true},{"id":"social","visible":true},{"id":"israel","visible":true},{"id":"sports","visible":true},{"id":"tech","visible":true},{"id":"post","visible":true},{"id":"install","visible":true},{"id":"directory","visible":true},{"id":"ads","visible":true},{"id":"duty","visible":true},{"id":"buses","visible":true},{"id":"emergency","visible":true}]'::jsonb,
  true
),
updated_at = now()
where id = 1 and jsonb_typeof(data) = 'object';
