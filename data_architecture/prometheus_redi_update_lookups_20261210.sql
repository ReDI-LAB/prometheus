-- Prometheus Redi: registration-form lookup values, 10 December 2026.
-- Run the ENTIRE file with stop-on-error as the database owner in prometheus_redi.
-- Data-only update for an installed schema. Safe to repeat.
-- Existing codes, member values, custom lookup rows and table structure are retained.
-- mr -> Herr; ms -> Frau. The separate screenshot option Ms uses the new code ms_en.
-- Er is copied literally from the screenshots; no title expansion is inferred.
-- unspecified remains available for legacy data, after the screenshot choices.
BEGIN;
SET LOCAL search_path=pg_catalog,public;
SET LOCAL lock_timeout='15s';

DO $guard$
BEGIN
    IF current_database()<>'prometheus_redi'
       OR current_setting('server_version_num')::integer<170000
       OR to_regclass('public.members') IS NULL
       OR to_regclass('public.salutations') IS NULL
       OR to_regclass('public.genders') IS NULL THEN
        RAISE EXCEPTION 'Connect to the installed prometheus_redi database on PostgreSQL 17+; no lookup values were changed.';
    END IF;
END $guard$;

INSERT INTO public.salutations AS current_lookup (code, label, sort_order) VALUES
    ('mr', 'Herr', 1),
    ('ms', 'Frau', 2),
    ('ms_en', 'Ms', 3),
    ('er', 'Er', 4),
    ('dr', 'Dr', 5),
    ('prof', 'Prof', 6),
    ('other', 'Sonstiges', 7),
    ('unspecified', 'Keine Angabe', 8)
ON CONFLICT (code) DO UPDATE
SET label=EXCLUDED.label, sort_order=EXCLUDED.sort_order
WHERE (current_lookup.label,current_lookup.sort_order)
      IS DISTINCT FROM (EXCLUDED.label,EXCLUDED.sort_order);

INSERT INTO public.genders AS current_lookup (code, label, sort_order) VALUES
    ('male', 'Männlich', 1),
    ('female', 'Weiblich', 2),
    ('diverse', 'Divers', 3),
    ('unspecified', 'Keine Angabe', 4)
ON CONFLICT (code) DO UPDATE
SET label=EXCLUDED.label, sort_order=EXCLUDED.sort_order
WHERE (current_lookup.label,current_lookup.sort_order)
      IS DISTINCT FROM (EXCLUDED.label,EXCLUDED.sort_order);

SELECT code,label,sort_order FROM public.salutations ORDER BY sort_order,code;
SELECT code,label,sort_order FROM public.genders ORDER BY sort_order,code;
COMMIT;
