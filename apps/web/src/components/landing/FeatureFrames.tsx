/**
 * Schematic previews of real SocialApp screens, drawn as inline SVG.
 *
 * These are deliberately diagrammatic rather than screenshots: they show the
 * shape and states of each surface without implying output the deployment has
 * not produced. No external image assets, so nothing 404s and nothing is
 * fetched from a third party.
 */

const FRAME = "h-full w-full";

function Chrome({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <figure className="sweep-host rounded-xl border border-ink/15 bg-surface-raised shadow-sm">
      <div className="flex items-center gap-1.5 border-b border-ink/10 bg-surface px-3 py-2">
        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-error/45" />
        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-warning/45" />
        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-success/45" />
        <span className="ml-2 truncate text-[11px] font-medium text-ink-muted">{label}</span>
      </div>
      <div className="p-3">{children}</div>
      <figcaption className="sr-only">{label}</figcaption>
    </figure>
  );
}

/** Caption generation: brief in, provider variants out, one selected. */
export function CaptionFrame() {
  return (
    <Chrome label="Create · Caption & Copy">
      <svg viewBox="0 0 320 180" className={FRAME} role="img" aria-label="A caption brief producing three provider variants, with one selected for review">
        <rect x="0" y="0" width="320" height="30" rx="5" fill="hsl(var(--primary-50))" />
        <text x="9" y="19" fontSize="9" fill="hsl(var(--primary-900))" fontWeight="600">Objective: announce the new seasonal menu</text>

        {[0, 1, 2].map((index) => {
          const y = 40 + index * 46;
          const selected = index === 0;
          return (
            <g key={index}>
              <rect
                x="0" y={y} width="320" height="38" rx="5"
                fill={selected ? "hsl(var(--primary-50))" : "hsl(var(--surface))"}
                stroke={selected ? "hsl(var(--primary-700))" : "hsl(var(--ink) / 0.14)"}
                strokeWidth={selected ? 1.5 : 1}
              />
              <rect x="9" y={y + 8} width={selected ? 210 : 178} height="4.5" rx="2.25" fill="hsl(var(--ink) / 0.55)" />
              <rect x="9" y={y + 18} width={selected ? 168 : 140} height="4.5" rx="2.25" fill="hsl(var(--ink) / 0.28)" />
              <rect x="9" y={y + 28} width="46" height="4.5" rx="2.25" fill="hsl(var(--primary-700) / 0.6)" />
              {selected ? (
                <>
                  <circle cx="300" cy={y + 19} r="8" fill="hsl(var(--primary-700))" />
                  <path d={`M296 ${y + 19} l3 3 l6 -6`} stroke="white" strokeWidth="1.8" fill="none" strokeLinecap="round" />
                </>
              ) : (
                <circle cx="300" cy={y + 19} r="8" fill="none" stroke="hsl(var(--ink) / 0.2)" strokeWidth="1.4" />
              )}
            </g>
          );
        })}
      </svg>
    </Chrome>
  );
}

/** Image generation: prompt, aspect ratio, and a provider-returned frame. */
export function ImageFrame() {
  return (
    <Chrome label="Create · Visual Content">
      <svg viewBox="0 0 320 180" className={FRAME} role="img" aria-label="An image brief with template and aspect ratio controls beside a generated image slot">
        <rect x="0" y="0" width="150" height="180" rx="5" fill="hsl(var(--surface))" stroke="hsl(var(--ink) / 0.12)" />
        <text x="9" y="17" fontSize="8" fontWeight="600" fill="hsl(var(--ink-muted))">PROMPT</text>
        <rect x="9" y="24" width="130" height="4" rx="2" fill="hsl(var(--ink) / 0.4)" />
        <rect x="9" y="33" width="112" height="4" rx="2" fill="hsl(var(--ink) / 0.4)" />
        <rect x="9" y="42" width="84" height="4" rx="2" fill="hsl(var(--ink) / 0.22)" />

        <text x="9" y="66" fontSize="8" fontWeight="600" fill="hsl(var(--ink-muted))">TEMPLATE</text>
        {["Product", "Lifestyle", "Abstract"].map((label, index) => (
          <g key={label}>
            <rect
              x={9 + index * 44} y="72" width="40" height="15" rx="7.5"
              fill={index === 0 ? "hsl(var(--primary-700))" : "hsl(var(--ink) / 0.06)"}
            />
            <text
              x={29 + index * 44} y="82.5" fontSize="7" textAnchor="middle"
              fill={index === 0 ? "white" : "hsl(var(--ink-muted))"}
            >
              {label}
            </text>
          </g>
        ))}

        <text x="9" y="108" fontSize="8" fontWeight="600" fill="hsl(var(--ink-muted))">RATIO</text>
        {["1:1", "4:5", "9:16", "16:9"].map((label, index) => (
          <g key={label}>
            <rect
              x={9 + index * 33} y="114" width="29" height="15" rx="4"
              fill={index === 1 ? "hsl(var(--accent) / 0.16)" : "transparent"}
              stroke={index === 1 ? "hsl(var(--accent))" : "hsl(var(--ink) / 0.18)"}
            />
            <text x={23.5 + index * 33} y="124.5" fontSize="7" textAnchor="middle" fill="hsl(var(--ink-muted))">{label}</text>
          </g>
        ))}

        <rect x="9" y="146" width="130" height="22" rx="5" fill="hsl(var(--accent))" />
        <text x="74" y="160" fontSize="8" fontWeight="700" textAnchor="middle" fill="white">Generate · 5 credits</text>

        {/* Generated frame, 4:5 to match the selected ratio. */}
        <rect x="162" y="0" width="158" height="180" rx="5" fill="hsl(var(--primary-900))" />
        <rect x="178" y="14" width="126" height="132" rx="4" fill="hsl(var(--primary-700) / 0.35)" />
        <circle cx="241" cy="66" r="21" fill="hsl(var(--accent) / 0.45)" />
        <path d="M196 132 L224 96 L248 124 L266 104 L286 132 Z" fill="hsl(var(--surface) / 0.34)" />
        <rect x="178" y="154" width="74" height="5" rx="2.5" fill="white" opacity="0.7" />
        <rect x="178" y="164" width="52" height="4" rx="2" fill="white" opacity="0.35" />
        <g className="animate-float">
          <rect x="262" y="152" width="42" height="17" rx="8.5" fill="hsl(var(--success) / 0.9)" />
          <text x="283" y="164" fontSize="7.5" fontWeight="700" textAnchor="middle" fill="white">REVIEW</text>
        </g>
      </svg>
    </Chrome>
  );
}

/** Calendar management: a month grid with scheduled and draft slots. */
export function CalendarFrame() {
  const filled: Record<number, "scheduled" | "review" | "published"> = {
    3: "published", 5: "scheduled", 8: "review", 11: "scheduled",
    14: "published", 17: "scheduled", 19: "review", 23: "scheduled",
    26: "published", 28: "scheduled",
  };
  const colour = {
    scheduled: "hsl(var(--primary-700))",
    review: "hsl(var(--warning))",
    published: "hsl(var(--success))",
  };

  return (
    <Chrome label="Calendar · Month">
      <svg viewBox="0 0 320 180" className={FRAME} role="img" aria-label="A month calendar with published, scheduled, and in-review slots">
        {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
          <text key={index} x={22 + index * 44} y="10" fontSize="7.5" fontWeight="600" textAnchor="middle" fill="hsl(var(--ink-muted))">
            {day}
          </text>
        ))}
        {Array.from({ length: 28 }, (_, cell) => {
          const column = cell % 7;
          const row = Math.floor(cell / 7);
          const x = 2 + column * 44;
          const y = 18 + row * 40;
          const state = filled[cell];
          return (
            <g key={cell}>
              <rect x={x} y={y} width="40" height="36" rx="4" fill="hsl(var(--surface))" stroke="hsl(var(--ink) / 0.1)" />
              <text x={x + 4} y={y + 10} fontSize="6.5" fill="hsl(var(--ink-muted))">{cell + 1}</text>
              {state && (
                <>
                  <rect x={x + 4} y={y + 14} width="32" height="7" rx="3.5" fill={colour[state]} opacity="0.85" />
                  <rect x={x + 4} y={y + 24} width="21" height="5" rx="2.5" fill={colour[state]} opacity="0.35" />
                </>
              )}
            </g>
          );
        })}
        <g className="animate-float">
          <rect x="228" y="140" width="88" height="34" rx="6" fill="hsl(var(--primary-900))" />
          <text x="236" y="154" fontSize="7.5" fontWeight="700" fill="white">Fri 17 · 09:00</text>
          <text x="236" y="166" fontSize="7" fill="hsl(var(--surface) / 0.65)">Instagram · Scheduled</text>
        </g>
      </svg>
    </Chrome>
  );
}

/** Approval workflow: the state machine content actually moves through. */
export function ApprovalFrame() {
  const stages = ["Draft", "Review", "Approved", "Scheduled"];
  return (
    <Chrome label="Content · Approval">
      <svg viewBox="0 0 320 180" className={FRAME} role="img" aria-label="Content moving from draft through review and approval to scheduled">
        <path
          d="M40 34 H280"
          stroke="hsl(var(--primary-700) / 0.35)"
          strokeWidth="2"
          strokeLinecap="round"
          className="animate-draw"
          style={{ "--dash": "240" } as React.CSSProperties}
        />
        {stages.map((stage, index) => {
          const x = 40 + index * 80;
          const done = index < 2;
          return (
            <g key={stage}>
              {index === 2 && <circle cx={x} cy="34" r="13" fill="hsl(var(--primary-700) / 0.22)" className="animate-pulse-ring" />}
              <circle
                cx={x} cy="34" r="11"
                fill={done ? "hsl(var(--primary-700))" : index === 2 ? "hsl(var(--accent))" : "hsl(var(--surface))"}
                stroke={index === 3 ? "hsl(var(--ink) / 0.2)" : "none"}
              />
              {done && <path d={`M${x - 4} 34 l3 3 l6 -6`} stroke="white" strokeWidth="1.8" fill="none" strokeLinecap="round" />}
              <text x={x} y="58" fontSize="8" fontWeight="600" textAnchor="middle" fill="hsl(var(--ink))">{stage}</text>
            </g>
          );
        })}

        <rect x="0" y="74" width="320" height="100" rx="5" fill="hsl(var(--surface))" stroke="hsl(var(--ink) / 0.12)" />
        {[
          { who: "Generated by OpenAI", when: "09:02", tone: "hsl(var(--ink-muted))" },
          { who: "Edited by Priya", when: "09:14", tone: "hsl(var(--ink-muted))" },
          { who: "Approved by Priya", when: "09:15", tone: "hsl(var(--success))" },
        ].map((row, index) => (
          <g key={row.who}>
            <circle cx="14" cy={92 + index * 26} r="3" fill={row.tone} />
            <text x="26" y={95 + index * 26} fontSize="8" fill="hsl(var(--ink))">{row.who}</text>
            <text x="300" y={95 + index * 26} fontSize="7.5" textAnchor="end" fill="hsl(var(--ink-muted))">{row.when}</text>
            {index < 2 && <line x1="14" y1={95 + index * 26} x2="14" y2={115 + index * 26} stroke="hsl(var(--ink) / 0.14)" />}
          </g>
        ))}
        <text x="26" y="166" fontSize="7" fill="hsl(var(--ink-muted))">Every transition is written to the audit trail</text>
      </svg>
    </Chrome>
  );
}

/** Brand Brain: saved context that every later request reuses. */
export function BrandFrame() {
  return (
    <Chrome label="Brand · Brand Brain">
      <svg viewBox="0 0 320 180" className={FRAME} role="img" aria-label="Saved brand context feeding every generation request">
        <circle cx="72" cy="90" r="34" fill="hsl(var(--primary-900))" />
        <text x="72" y="86" fontSize="9" fontWeight="700" textAnchor="middle" fill="white">BRAND</text>
        <text x="72" y="99" fontSize="8" textAnchor="middle" fill="hsl(var(--surface) / 0.6)">BRAIN</text>
        <circle cx="72" cy="90" r="42" fill="hsl(var(--primary-700) / 0.18)" className="animate-pulse-ring" />

        {[
          "Industry & location", "Audience", "Tone of voice",
          "Products & services", "Words to use", "Words to avoid",
        ].map((label, index) => {
          const y = 12 + index * 27;
          return (
            <g key={label}>
              <path d={`M114 ${y + 8} C 140 ${y + 8}, 140 90, 158 90`} stroke="hsl(var(--ink) / 0.16)" fill="none" />
              <rect x="128" y={y} width="120" height="18" rx="9" fill="hsl(var(--surface))" stroke="hsl(var(--ink) / 0.14)" />
              <text x="138" y={y + 12} fontSize="7.5" fill="hsl(var(--ink))">{label}</text>
            </g>
          );
        })}

        <rect x="262" y="72" width="54" height="36" rx="5" fill="hsl(var(--accent) / 0.14)" stroke="hsl(var(--accent))" />
        <text x="289" y="88" fontSize="7" fontWeight="700" textAnchor="middle" fill="hsl(var(--ink))">EVERY</text>
        <text x="289" y="99" fontSize="7" fontWeight="700" textAnchor="middle" fill="hsl(var(--ink))">REQUEST</text>
      </svg>
    </Chrome>
  );
}

/** Automation: a recurring recipe that still stops at review. */
export function AutomationFrame() {
  return (
    <Chrome label="Automation · Recipes">
      <svg viewBox="0 0 320 180" className={FRAME} role="img" aria-label="A scheduled automation recipe producing drafts that wait for review">
        <rect x="0" y="0" width="320" height="44" rx="5" fill="hsl(var(--primary-50))" stroke="hsl(var(--primary-700) / 0.2)" />
        <text x="10" y="18" fontSize="8.5" fontWeight="700" fill="hsl(var(--primary-900))">Weekly content mix</text>
        <text x="10" y="32" fontSize="7.5" fill="hsl(var(--ink-muted))">cron 0 8 * * 1 · 5 posts · Instagram</text>
        <g className="animate-float">
          <rect x="258" y="12" width="52" height="19" rx="9.5" fill="hsl(var(--success) / 0.9)" />
          <text x="284" y="25" fontSize="7.5" fontWeight="700" textAnchor="middle" fill="white">ACTIVE</text>
        </g>

        {[0, 1, 2, 3, 4].map((index) => {
          const x = 2 + index * 64;
          return (
            <g key={index}>
              <rect x={x} y="58" width="58" height="62" rx="5" fill="hsl(var(--surface))" stroke="hsl(var(--ink) / 0.12)" />
              <rect x={x + 6} y="66" width="34" height="4" rx="2" fill="hsl(var(--ink) / 0.45)" />
              <rect x={x + 6} y="75" width="46" height="4" rx="2" fill="hsl(var(--ink) / 0.22)" />
              <rect x={x + 6} y="84" width="28" height="4" rx="2" fill="hsl(var(--ink) / 0.22)" />
              <rect x={x + 6} y="100" width="40" height="13" rx="6.5" fill="hsl(var(--warning) / 0.22)" />
              <text x={x + 26} y="109" fontSize="6.5" fontWeight="700" textAnchor="middle" fill="hsl(var(--ink))">REVIEW</text>
            </g>
          );
        })}

        <rect x="0" y="132" width="320" height="42" rx="5" fill="hsl(var(--primary-900))" />
        <text x="12" y="149" fontSize="8" fontWeight="600" fill="white">Nothing publishes on its own</text>
        <text x="12" y="163" fontSize="7.5" fill="hsl(var(--surface) / 0.6)">Generated drafts always wait for a person</text>
      </svg>
    </Chrome>
  );
}

/** Analytics: production data that is real, platform data that is gated. */
export function AnalyticsFrame() {
  const bars = [34, 52, 41, 68, 57, 76, 62];
  return (
    <Chrome label="Analytics · Performance">
      <svg viewBox="0 0 320 180" className={FRAME} role="img" aria-label="Content production charted from workspace data, with platform metrics marked unavailable">
        {[
          { label: "Created", value: "128" },
          { label: "Approved", value: "96" },
          { label: "Scheduled", value: "41" },
        ].map((stat, index) => (
          <g key={stat.label}>
            <rect x={2 + index * 106} y="0" width="100" height="40" rx="5" fill="hsl(var(--surface))" stroke="hsl(var(--ink) / 0.12)" />
            <text x={12 + index * 106} y="15" fontSize="7" fill="hsl(var(--ink-muted))">{stat.label}</text>
            <text x={12 + index * 106} y="32" fontSize="14" fontWeight="700" fill="hsl(var(--ink))">{stat.value}</text>
          </g>
        ))}

        <rect x="2" y="50" width="204" height="124" rx="5" fill="hsl(var(--surface))" stroke="hsl(var(--ink) / 0.12)" />
        {bars.map((height, index) => (
          <rect
            key={index}
            x={16 + index * 27} y={158 - height} width="16" height={height} rx="3"
            fill="hsl(var(--primary-700))" opacity={0.35 + index * 0.09}
          />
        ))}
        <line x1="10" y1="158" x2="198" y2="158" stroke="hsl(var(--ink) / 0.16)" />
        <text x="10" y="170" fontSize="6.5" fill="hsl(var(--ink-muted))">Content produced per week</text>

        <rect x="214" y="50" width="104" height="124" rx="5" fill="none" stroke="hsl(var(--ink) / 0.2)" strokeDasharray="4 3" />
        <text x="266" y="98" fontSize="7.5" fontWeight="600" textAnchor="middle" fill="hsl(var(--ink-muted))">Reach &amp; likes</text>
        <text x="266" y="112" fontSize="6.5" textAnchor="middle" fill="hsl(var(--ink-muted))">need a connected</text>
        <text x="266" y="122" fontSize="6.5" textAnchor="middle" fill="hsl(var(--ink-muted))">platform account</text>
      </svg>
    </Chrome>
  );
}
