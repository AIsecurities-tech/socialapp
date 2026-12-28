\pset format unaligned
\pset fieldsep ' | '
select key, "isEnabled", array_length("workspaceIds",1) as scoped, "updatedBy", "updatedAt"
from "FeatureFlag" order by key;
select '--- flag audit ---';
select action, metadata::text, "createdAt" from "AuditLog"
where action like 'admin.flag%' order by "createdAt" desc limit 10;
