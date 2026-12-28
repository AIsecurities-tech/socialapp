\pset format unaligned
\pset fieldsep ' | '
select name, "priceMonthlyCents", credits, "maxPlatforms", "maxBrands", "maxUsers", "imageGenLimit", "automationEnabled", "advancedAiEnabled", "isActive"
from "Plan" order by "priceMonthlyCents";