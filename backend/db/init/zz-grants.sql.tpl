-- Grants for the prometheus_api and prometheus_staff roles.
-- Included by zz-roles.sh inside its transaction, as the database owner.
-- The extension .tpl keeps the container from running this file on its own.
--
-- Everything is granted on the parent tables only. Queries go through the
-- parent of a partitioned table, and PostgreSQL checks only the parent's
-- privileges, so monthly partitions created later by
-- ensure_monthly_partitions need no grants (and no ALTER DEFAULT PRIVILEGES).
-- Direct access to a single partition stays denied.
--
-- Triggers that write archive, history or code-counter tables run as the
-- owner (SECURITY DEFINER), so neither role gets any privilege on those
-- tables. Only the owner can run ensure_monthly_partitions, redact_person or
-- change the schema.

-- No implicit access: only these two roles (and the owner) may connect and use the schema.
REVOKE ALL ON DATABASE prometheus_redi FROM PUBLIC;
GRANT CONNECT ON DATABASE prometheus_redi TO prometheus_api, prometheus_staff;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO prometheus_api, prometheus_staff;

-- Start both roles from nothing, so running this again applies exactly this list.
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM prometheus_api, prometheus_staff;

-- API: lookup lists and sectors for GET /api/v1/lookups.
GRANT SELECT ON public.salutations, public.genders, public.countries,
    public.contact_relationships, public.caller_types, public.call_topics,
    public.sectors
    TO prometheus_api;

-- API: clubhouses and staff lists; clubhouses is also read by the member
-- status trigger (refresh_member_on_write), which runs as the caller.
GRANT SELECT ON public.clubhouses, public.staff TO prometheus_api;

-- API: member reads with live status.
GRANT SELECT ON public.members_current TO prometheus_api;

-- API: the tables it creates rows in. SELECT is needed to read back the
-- generated values (INSERT ... RETURNING) and for the list endpoints.
GRANT SELECT, INSERT ON public.members, public.attendance, public.phone_calls
    TO prometheus_api;

-- API: emergency contacts are only created, never listed, so the API may
-- read back only the generated columns, not names or phone numbers.
GRANT INSERT, SELECT (contact_id, created_at) ON public.emergency_contacts TO prometheus_api;

-- API: a new attendance row fires refresh_attendance_members, which runs as
-- the caller, locks the member rows and sets members.updated_at. This column
-- is the only one the API can update; touch_updated_at overwrites it anyway.
GRANT UPDATE (updated_at) ON public.members TO prometheus_api;

-- Staff: read everything the API reads.
GRANT SELECT ON public.salutations, public.genders, public.countries,
    public.contact_relationships, public.caller_types, public.call_topics,
    public.sectors, public.clubhouses, public.staff, public.members_current
    TO prometheus_staff;

-- Staff: correct and remove data in the four working tables. Deletions are
-- archived by triggers that run as the owner; set prometheus.deleted_by and
-- prometheus.deletion_reason with set_config in the same transaction.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.members, public.attendance,
    public.phone_calls, public.emergency_contacts
    TO prometheus_staff;
