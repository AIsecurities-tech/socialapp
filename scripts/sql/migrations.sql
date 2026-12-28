\pset format unaligned
\pset fieldsep ' | '
select migration_name, started_at, finished_at, rolled_back_at, applied_steps_count, left(coalesce(logs,''), 400) as logs
from "_prisma_migrations" order by started_at;
