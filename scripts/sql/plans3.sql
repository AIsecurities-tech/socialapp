\pset format unaligned
\pset fieldsep ' | '
select name, credits, "textGenLimit", "imageGenLimit", "videoGenLimit", "maxPlatforms", "maxBrands", "maxUsers"
from "Plan" order by "priceMonthlyCents";