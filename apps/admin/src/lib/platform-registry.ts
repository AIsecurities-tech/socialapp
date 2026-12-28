import { prisma } from "@socialapp/db";

/**
 * The platform's known feature flags and system settings.
 *
 * The registry is the source of truth for *what exists*; the database is the
 * source of truth for *what it is set to*. Rows are created on first read so a
 * fresh deployment shows the full catalogue instead of an empty screen, and the
 * definitions below double as the documentation an operator reads in the UI.
 */

export interface FeatureFlagDefinition {
  key: string;
  description: string;
  /** What the platform does when the flag is off. Stated so nothing is implied. */
  offBehaviour: string;
  defaultEnabled: boolean;
}

export const FEATURE_FLAG_DEFINITIONS: FeatureFlagDefinition[] = [
  {
    key: "client.automation",
    description: "Lets client workspaces create scheduled automations, subject to their plan.",
    offBehaviour: "The Automation screens stay readable but no new automation can be created.",
    defaultEnabled: true,
  },
  {
    key: "client.bulk_generation",
    description: "Enables the Create My Month autopilot that queues a batch of posts.",
    offBehaviour: "Bulk generation requests are rejected; single generation still works.",
    defaultEnabled: true,
  },
  {
    key: "client.image_generation",
    description: "Enables the Visual Content module.",
    offBehaviour: "Image generation requests are rejected with an explicit reason.",
    defaultEnabled: true,
  },
  {
    key: "client.self_serve_signup",
    description: "Allows new workspaces to be created from the public signup form.",
    offBehaviour: "Signup returns a closed-registration message; administrators create accounts.",
    defaultEnabled: true,
  },
  {
    key: "client.direct_publishing",
    description: "Master switch for publishing straight to a connected social account.",
    offBehaviour: "Approved content can still be exported manually; no publish call is attempted.",
    defaultEnabled: false,
  },
  {
    key: "platform.landing_testimonials",
    description: "Shows published testimonials on the public landing page.",
    offBehaviour: "The testimonials section is omitted entirely rather than shown empty.",
    defaultEnabled: true,
  },
  {
    key: "platform.maintenance_banner",
    description: "Displays the maintenance notice configured in System configuration.",
    offBehaviour: "No banner is rendered.",
    defaultEnabled: false,
  },
];

export interface SystemSettingDefinition {
  key: string;
  category: "Platform" | "Security" | "Content" | "Operations";
  label: string;
  description: string;
  kind: "STRING" | "NUMBER" | "BOOLEAN" | "JSON";
  defaultValue: string;
}

export const SYSTEM_SETTING_DEFINITIONS: SystemSettingDefinition[] = [
  {
    key: "platform.support_email",
    category: "Platform",
    label: "Support email",
    description: "Shown to clients as the contact route for help. Display only — no mail is sent from the app.",
    kind: "STRING",
    defaultValue: "support@socialapp.app",
  },
  {
    key: "platform.maintenance_message",
    category: "Platform",
    label: "Maintenance message",
    description: "Rendered when the platform.maintenance_banner flag is on.",
    kind: "STRING",
    defaultValue: "Scheduled maintenance is in progress. Generation may be slower than usual.",
  },
  {
    key: "content.default_language",
    category: "Content",
    label: "Default generation language",
    description: "Applied to new brands that do not set their own language.",
    kind: "STRING",
    defaultValue: "en",
  },
  {
    key: "content.review_required",
    category: "Content",
    label: "Require review before scheduling",
    description: "When true, content must be approved before it can be scheduled or published.",
    kind: "BOOLEAN",
    defaultValue: "true",
  },
  {
    key: "content.max_bulk_batch",
    category: "Content",
    label: "Maximum bulk batch size",
    description: "Upper bound on posts queued by a single autopilot run.",
    kind: "NUMBER",
    defaultValue: "30",
  },
  {
    key: "security.session_hours",
    category: "Security",
    label: "Session lifetime (hours)",
    description: "How long a signed session cookie stays valid. Applies to sessions issued after the change.",
    kind: "NUMBER",
    defaultValue: "168",
  },
  {
    key: "security.min_password_length",
    category: "Security",
    label: "Minimum password length",
    description: "Enforced on password changes and resets.",
    kind: "NUMBER",
    defaultValue: "12",
  },
  {
    key: "security.admin_ip_allowlist",
    category: "Security",
    label: "Admin IP allowlist",
    description:
      "Advisory only. This deployment does not enforce IP restrictions in application code; put them in your proxy or load balancer.",
    kind: "JSON",
    defaultValue: "[]",
  },
  {
    key: "operations.job_max_attempts",
    category: "Operations",
    label: "Job retry attempts",
    description: "Default maximum attempts for newly queued background jobs.",
    kind: "NUMBER",
    defaultValue: "5",
  },
  {
    key: "operations.provider_timeout_ms",
    category: "Operations",
    label: "Provider timeout (ms)",
    description: "How long a single AI provider call may run before it is treated as failed.",
    kind: "NUMBER",
    defaultValue: "60000",
  },
];

/** Creates any registry entries that are missing, then returns every flag. */
export async function listFeatureFlags() {
  const existing = await prisma.featureFlag.findMany();
  const known = new Map(existing.map((flag) => [flag.key, flag]));
  const missing = FEATURE_FLAG_DEFINITIONS.filter((definition) => !known.has(definition.key));

  if (missing.length > 0) {
    await prisma.featureFlag.createMany({
      data: missing.map((definition) => ({
        key: definition.key,
        description: definition.description,
        isEnabled: definition.defaultEnabled,
        workspaceIds: [],
      })),
      skipDuplicates: true,
    });
  }

  const rows = missing.length > 0 ? await prisma.featureFlag.findMany() : existing;
  return rows
    .map((row) => {
      const definition = FEATURE_FLAG_DEFINITIONS.find((candidate) => candidate.key === row.key);
      return {
        key: row.key,
        description: row.description,
        offBehaviour: definition?.offBehaviour ?? "Not described in the registry.",
        isEnabled: row.isEnabled,
        workspaceIds: row.workspaceIds,
        inRegistry: Boolean(definition),
        updatedAt: row.updatedAt,
        updatedBy: row.updatedBy,
      };
    })
    .sort((left, right) => left.key.localeCompare(right.key));
}

/** Creates any registry entries that are missing, then returns every setting. */
export async function listSystemSettings() {
  const existing = await prisma.systemSetting.findMany();
  const known = new Map(existing.map((setting) => [setting.key, setting]));
  const missing = SYSTEM_SETTING_DEFINITIONS.filter((definition) => !known.has(definition.key));

  if (missing.length > 0) {
    await prisma.systemSetting.createMany({
      data: missing.map((definition) => ({
        key: definition.key,
        category: definition.category,
        label: definition.label,
        description: definition.description,
        kind: definition.kind,
        value: definition.defaultValue,
      })),
      skipDuplicates: true,
    });
  }

  const rows = missing.length > 0 ? await prisma.systemSetting.findMany() : existing;
  return rows
    .map((row) => ({
      key: row.key,
      category: row.category,
      label: row.label,
      description: row.description,
      kind: row.kind,
      value: row.value,
      defaultValue: SYSTEM_SETTING_DEFINITIONS.find((candidate) => candidate.key === row.key)?.defaultValue ?? null,
      updatedAt: row.updatedAt,
      updatedBy: row.updatedBy,
    }))
    .sort((left, right) => left.category.localeCompare(right.category) || left.label.localeCompare(right.label));
}

/** Rejects a value that does not match the declared kind. */
export function validateSettingValue(kind: string, value: string): string | null {
  if (kind === "NUMBER") {
    return Number.isFinite(Number(value)) && value.trim() !== "" ? null : "Enter a number.";
  }
  if (kind === "BOOLEAN") {
    return value === "true" || value === "false" ? null : "Use true or false.";
  }
  if (kind === "JSON") {
    try {
      JSON.parse(value);
      return null;
    } catch {
      return "Enter valid JSON.";
    }
  }
  return value.length <= 2000 ? null : "Keep this under 2000 characters.";
}
