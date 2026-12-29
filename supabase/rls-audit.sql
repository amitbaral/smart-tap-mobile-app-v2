-- ═══════════════════════════════════════════════════════════════════════════
-- SmartTap RLS Audit
-- Project: rewoerqjjljhnsjuxpmg (Smart Tap)
--
-- Run in Supabase Studio → SQL Editor. Read-only; safe on production.
--
-- WHY THIS MATTERS: role gating in the mobile app is client-side only.
-- Data protection MUST come from RLS policies. This script surfaces the
-- current state so gaps can be reviewed against the expected matrix below.
--
-- EXPECTED POLICY MATRIX (derived from app usage):
--
--   profiles
--     SELECT  : owner (user_id = auth.uid()) OR anon/authenticated read by id
--               (public card route /user/[id] has no auth) OR admin
--     UPDATE  : owner OR admin
--     INSERT/DELETE: admin only (profiles are provisioned via admin/web app)
--
--   roles
--     SELECT  : own row (user_id = auth.uid()). NOT readable by others —
--               the app resolves its OWN role only.
--     WRITE   : service_role only (no client policies)
--
--   profile_appearance_settings, products, social_media_links, services,
--   quick_links, sections_visibility  (all keyed by profile_id)
--     SELECT  : public read when parent profile is published (public card),
--               or owner/admin via join to profiles.user_id
--     WRITE   : owner of the parent profile OR admin
--
--   get_admin_users (RPC) — returns emails of ALL users:
--     SECURITY DEFINER, stable search_path, and must verify caller is
--     super_admin/admin internally, or be EXECUTE-restricted to a DB role
--     no client can claim. If any authenticated user can call it, that is
--     a critical finding.
-- ═══════════════════════════════════════════════════════════════════════════

-- 1 ── Tables WITHOUT Row Level Security enabled (critical if any) ----------
select
  c.relname                          as table_name,
  case c.relrowsecurity when true then 'ENABLED' else '❌ DISABLED' end as rls,
  coalesce(p.n_policies, 0)          as policies
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
left join (
  select pc.relname, count(pol.policy_name) as n_policies
  from pg_policy pol
  join pg_class pc on pc.oid = pol.polrelid
  group by pc.relname
) p on p.relname = c.relname
where n.nspname = 'public'
  and c.relkind in ('r', 'p')
order by rls desc, table_name;

-- 2 ── Every policy: table, name, command, roles applied to ------------------
select
  tablename  as table_name,
  policyname,
  cmd        as command,
  roles,
  qual       as using_expression,
  with_check as with_check_expression
from pg_policies
where schemaname = 'public'
order by tablename, cmd;

-- 3 ── Functions callable by clients (SECURITY DEFINER review) ---------------
-- get_admin_users leaks every user's email — verify it gates on admin role.
select
  p.proname                                   as function_name,
  p.prosecdef                                 as security_definer,
  p.proconfig ->> 'search_path'               as search_path,
  array_to_string(proacl::text[], ', ')        as execute_grants
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
order by p.prosecdef desc, p.proname;

-- 4 ── What can the ANON (signed-out) role actually read? --------------------
-- Public card route /user/[id] needs SOME anon read access; anything beyond
-- profiles + card content tables is over-exposed.
select distinct
  grantee,
  table_name,
  privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and grantee in ('anon', 'authenticated')
order by grantee, table_name, privilege_type;
