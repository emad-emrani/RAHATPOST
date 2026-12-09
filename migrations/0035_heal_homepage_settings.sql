-- 0035_heal_homepage_settings.sql
-- Repair production site_settings (id = 1) so corrupted or missing home/texts keys never blank the homepage.
delete from site_settings where id = 1 and (data is null or jsonb_typeof(data) <> 'object');
update site_settings
set data = jsonb_set(
  jsonb_set(
    data,
    '{texts}',
    case when jsonb_typeof(data->'texts') = 'object' then data->'texts' else '{}'::jsonb end,
    true
  ),
  '{home}',
  '[{"id":"weather","visible":true},{"id":"slider","visible":true},{"id":"search","visible":true},{"id":"tiles","visible":true},{"id":"quicklinks","visible":true},{"id":"news","visible":true},{"id":"matches","visible":true},{"id":"social","visible":true},{"id":"israel","visible":true},{"id":"sports","visible":true},{"id":"tech","visible":true},{"id":"post","visible":true},{"id":"install","visible":true},{"id":"buses","visible":true},{"id":"directory","visible":true},{"id":"ads","visible":true},{"id":"duty","visible":true},{"id":"emergency","visible":true}]'::jsonb,
  true
),
updated_at = now()
where id = 1;
