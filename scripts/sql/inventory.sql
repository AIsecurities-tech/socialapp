\pset format unaligned
\pset fieldsep ' = '
select 'tables', count(*)::text from information_schema.tables where table_schema='public'
union all select 'users', count(*)::text from "User"
union all select 'workspaces', count(*)::text from "Workspace"
union all select 'brands', count(*)::text from "Brand"
union all select 'adminUsers', count(*)::text from "AdminUser"
union all select 'aiProviders', count(*)::text from "AIProvider"
union all select 'aiModels', count(*)::text from "AIModel"
union all select 'features', count(*)::text from "Feature"
union all select 'plans', count(*)::text from "Plan"
union all select 'migrations_applied', count(*)::text from "_prisma_migrations" where finished_at is not null
union all select 'migrations_failed', count(*)::text from "_prisma_migrations" where finished_at is null;
