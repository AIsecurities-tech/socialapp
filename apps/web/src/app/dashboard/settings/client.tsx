"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { PageHeader, Tabs } from "@/components/dashboard/PageShell";
import { SignOutButton } from "@/components/dashboard/SignOutButton";

interface Account {
  user: { id: string; email: string; name: string | null; createdAt: string; mustResetPassword: boolean; hasPassword: boolean };
  workspace: {
    id: string;
    name: string;
    createdAt: string;
    role: string;
    canManage: boolean;
    members: { id: string; role: string; joinedAt: string; name: string | null; email: string }[];
  };
  brand: { id: string; name: string; language: string | null; tone: string | null; ctaStyle: string | null; industry: string | null; location: string | null };
  notifications: { id: string; type: string; message: string; readAt: string | null; createdAt: string }[];
  identities: { id: string; provider: "GOOGLE" | "FACEBOOK" | "MICROSOFT"; email: string | null; createdAt: string; lastLoginAt: string | null }[];
  signInMethodCount: number;
  emailDelivery: { available: boolean; reason: string };
}

const PROVIDER_LABELS: Record<Account["identities"][number]["provider"], string> = {
  GOOGLE: "Google",
  FACEBOOK: "Facebook",
  MICROSOFT: "Outlook",
};

const TABS = [
  { id: "profile", label: "Profile" },
  { id: "security", label: "Security" },
  { id: "notifications", label: "Notifications" },
  { id: "workspace", label: "Workspace" },
  { id: "preferences", label: "Preferences" },
];

type Notice = { message: string; type: "success" | "error" } | null;

export function SettingsClient({ account }: { account: Account }) {
  const tab = useSearchParams().get("tab") ?? "profile";
  const router = useRouter();

  const load = async () => {
    router.refresh();
  };

  return (
    <div>
      <PageHeader
        eyebrow="Settings"
        title="Account and workspace"
        description="Only settings that are actually stored appear here. Anything this deployment cannot deliver is labelled as unavailable rather than offered as a toggle."
      />
      <Tabs tabs={TABS} current={tab} basePath="/dashboard/settings" />

      <div className="max-w-3xl">
        {tab === "profile" && <ProfileTab account={account} onSaved={load} />}
        {tab === "security" && <SecurityTab account={account} onChanged={load} />}
        {tab === "notifications" && <NotificationsTab account={account} />}
        {tab === "workspace" && <WorkspaceTab account={account} onSaved={load} />}
        {tab === "preferences" && <PreferencesTab account={account} onSaved={load} />}
      </div>
    </div>
  );
}

function NoticeBanner({ notice }: { notice: Notice }) {
  if (!notice) return null;
  return (
    <div
      role={notice.type === "error" ? "alert" : "status"}
      className={`mb-6 rounded-lg border p-4 text-sm ${
        notice.type === "success" ? "border-success/25 bg-success/10 text-success" : "border-error/25 bg-error/10 text-error"
      }`}
    >
      {notice.message}
    </div>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs leading-5 text-ink-muted">{hint}</span>}
    </label>
  );
}

const inputClass =
  "mt-2 w-full rounded-lg border border-ink/15 bg-surface-raised px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-700/25 disabled:bg-ink/5 disabled:text-ink-muted";

function ProfileTab({ account, onSaved }: { account: Account; onSaved: () => Promise<void> }) {
  const [name, setName] = useState(account.user.name ?? "");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const response = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof payload.error === "string" ? payload.error : "Profile could not be saved.");
      setNotice({ message: "Profile saved.", type: "success" });
      await onSaved();
    } catch (caught) {
      setNotice({ message: caught instanceof Error ? caught.message : "Profile could not be saved.", type: "error" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <NoticeBanner notice={notice} />
      <Field label="Display name" hint="Shown on activity entries and approvals.">
        <input type="text" value={name} onChange={(event) => setName(event.target.value)} maxLength={120} required className={inputClass} />
      </Field>
      <Field label="Email address" hint="Email changes require administrator action so sign-in and audit history stay consistent.">
        <input type="email" value={account.user.email} disabled readOnly className={inputClass} />
      </Field>
      <Field label="Member since">
        <input type="text" value={new Date(account.user.createdAt).toLocaleDateString()} disabled readOnly className={inputClass} />
      </Field>
      <button
        type="submit"
        disabled={saving || name.trim().length === 0}
        className="rounded-lg bg-primary-700 px-5 py-3 text-sm font-semibold text-white hover:brightness-95 disabled:opacity-55"
      >
        {saving ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}

/** Linked social sign-ins, with the last-method-standing guard surfaced. */
function ConnectedAccounts({ account, onChanged }: { account: Account; onChanged: () => Promise<void> }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);

  async function unlink(id: string, label: string) {
    setBusy(id);
    setNotice(null);
    try {
      const response = await fetch(`/api/account/identities/${id}`, { method: "DELETE" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof payload.error === "string" ? payload.error : "The connection could not be removed.");
      setNotice({ message: `${label} disconnected.`, type: "success" });
      await onChanged();
    } catch (caught) {
      setNotice({ message: caught instanceof Error ? caught.message : "The connection could not be removed.", type: "error" });
    } finally {
      setBusy(null);
    }
  }

  const linkedProviders = new Set(account.identities.map((identity) => identity.provider));
  const unlinked = (["GOOGLE", "FACEBOOK", "MICROSOFT"] as const).filter((provider) => !linkedProviders.has(provider));

  return (
    <section aria-labelledby="connections-title">
      <h2 id="connections-title" className="font-display text-base font-semibold text-ink">
        Connected sign-in accounts
      </h2>
      <p className="mt-2 text-sm leading-6 text-ink-muted">
        You have {account.signInMethodCount} way{account.signInMethodCount === 1 ? "" : "s"} to sign in. The last one cannot be
        disconnected, so you can never lock yourself out.
      </p>

      <NoticeBanner notice={notice} />

      {account.identities.length > 0 ? (
        <ul className="mt-4 divide-y divide-ink/10 rounded-xl border border-ink/15 bg-surface-raised">
          {account.identities.map((identity) => (
            <li key={identity.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">{PROVIDER_LABELS[identity.provider]}</p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {identity.email ?? "no address reported"} · connected {new Date(identity.createdAt).toLocaleDateString()}
                  {identity.lastLoginAt ? ` · last used ${new Date(identity.lastLoginAt).toLocaleDateString()}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void unlink(identity.id, PROVIDER_LABELS[identity.provider])}
                disabled={busy === identity.id || account.signInMethodCount <= 1}
                title={account.signInMethodCount <= 1 ? "Set a password first, then you can disconnect this." : undefined}
                className="shrink-0 rounded-lg border border-ink/15 bg-surface px-3.5 py-2 text-sm font-medium text-ink hover:bg-ink/5 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy === identity.id ? "Removing…" : "Disconnect"}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 rounded-xl border border-dashed border-ink/20 bg-surface-raised p-5 text-sm text-ink-muted">
          No social accounts are connected. Signing in with Google, Facebook, or Outlook links it automatically.
        </p>
      )}

      {unlinked.length > 0 && (
        <p className="mt-3 text-xs leading-5 text-ink-muted">
          Not connected: {unlinked.map((provider) => PROVIDER_LABELS[provider]).join(", ")}. Sign out and use that provider on the sign-in
          screen to link it to this email.
        </p>
      )}
    </section>
  );
}

function SecurityTab({ account, onChanged }: { account: Account; onChanged: () => Promise<void> }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (newPassword !== confirm) {
      setNotice({ message: "The new passwords do not match.", type: "error" });
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const response = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const fieldMessage = payload.fields?.newPassword?.[0] ?? payload.fields?.currentPassword?.[0];
        throw new Error(fieldMessage ?? (typeof payload.error === "string" ? payload.error : "Password could not be changed."));
      }
      setNotice({ message: "Password changed. Any outstanding reset links were invalidated.", type: "success" });
      setCurrentPassword("");
      setNewPassword("");
      setConfirm("");
    } catch (caught) {
      setNotice({ message: caught instanceof Error ? caught.message : "Password could not be changed.", type: "error" });
    } finally {
      setSaving(false);
    }
  }

  // An account created through a social sign-in has no password to change. It
  // still needs to see its connections, so this branch shows them rather than
  // returning an otherwise empty tab.
  if (!account.user.hasPassword) {
    return (
      <div className="space-y-8">
        <div className="rounded-xl border border-dashed border-ink/25 bg-surface-raised p-6">
          <h2 className="font-display text-lg font-semibold text-ink">No password is set on this account</h2>
          <p className="mt-2 text-sm leading-6 text-ink-muted">
            You sign in with a connected account below, so there is no password to change.
          </p>
          <p className="mt-3 rounded-lg border border-warning/25 bg-warning/10 p-3 text-xs leading-5 text-ink">
            Setting a password needs a reset link by email, and this deployment has no email provider configured. Until one is added, a
            connected account is the only way in — which is why the last connection cannot be removed.
          </p>
        </div>

        <ConnectedAccounts account={account} onChanged={onChanged} />

        <SessionNotes />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <form onSubmit={submit} className="space-y-6">
        <NoticeBanner notice={notice} />
        <h2 className="font-display text-lg font-semibold text-ink">Change password</h2>
        <Field label="Current password">
          <input
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            required
            className={inputClass}
          />
        </Field>
        <Field
          label="New password"
          hint="At least 12 characters with upper and lower case, a number, and a symbol."
        >
          <input
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            required
            minLength={12}
            className={inputClass}
          />
        </Field>
        <Field label="Confirm new password">
          <input
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            required
            minLength={12}
            className={inputClass}
          />
        </Field>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-primary-700 px-5 py-3 text-sm font-semibold text-white hover:brightness-95 disabled:opacity-55"
        >
          {saving ? "Changing…" : "Change password"}
        </button>
      </form>

      <section aria-labelledby="mfa-title" className="rounded-xl border border-dashed border-ink/25 bg-surface-raised p-6">
        <h2 id="mfa-title" className="font-display text-base font-semibold text-ink">
          Two-factor authentication
        </h2>
        <p className="mt-2 text-sm leading-6 text-ink-muted">
          Not available in this deployment. Enabling it requires an enrolled authenticator secret store and recovery-code delivery,
          neither of which is configured, so it is not offered as a setting you can switch on.
        </p>
      </section>

      <ConnectedAccounts account={account} onChanged={onChanged} />

      <SessionNotes />
    </div>
  );
}

/** Shared between the password and social-only variants of the Security tab. */
function SessionNotes() {
  return (
    <section aria-labelledby="sessions-title">
      <h2 id="sessions-title" className="font-display text-base font-semibold text-ink">
        Sessions
      </h2>
      <p className="mt-2 text-sm leading-6 text-ink-muted">
        Sign-in uses a single signed session cookie. Signing out clears it immediately. There is no server-side session registry, so a
        list of active devices cannot be shown truthfully.
      </p>
      <div className="mt-4">
        <SignOutButton className="rounded-lg border border-ink/15 bg-surface px-4 py-2.5 text-sm font-medium text-ink hover:bg-ink/5 disabled:opacity-55" />
      </div>
    </section>
  );
}

function NotificationsTab({ account }: { account: Account }) {
  return (
    <div className="space-y-8">
      <section aria-labelledby="delivery-title" className="rounded-xl border border-dashed border-ink/25 bg-surface-raised p-6">
        <h2 id="delivery-title" className="font-display text-base font-semibold text-ink">
          Email delivery
        </h2>
        <p className="mt-2 text-sm leading-6 text-ink-muted">{account.emailDelivery.reason}</p>
      </section>

      <section aria-labelledby="inbox-title">
        <h2 id="inbox-title" className="font-display text-lg font-semibold text-ink">
          In-app notifications
        </h2>
        {account.notifications.length === 0 ? (
          <div className="card-surface mt-4 p-6">
            <p className="text-sm text-ink-muted">
              You have no notifications. Approval requests, failed generations, and publishing errors appear here.
            </p>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-ink/10 rounded-xl border border-ink/15 bg-surface-raised">
            {account.notifications.map((notification) => (
              <li key={notification.id} className="flex items-start gap-3 p-4">
                <span
                  aria-hidden="true"
                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${notification.readAt ? "bg-ink/20" : "bg-primary-700"}`}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-ink">{notification.message}</p>
                  <p className="mt-1 text-xs text-ink-muted">
                    {notification.type} · {new Date(notification.createdAt).toLocaleString()}
                    {notification.readAt ? " · read" : ""}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function WorkspaceTab({ account, onSaved }: { account: Account; onSaved: () => Promise<void> }) {
  const [workspaceName, setWorkspaceName] = useState(account.workspace.name);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const response = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceName: workspaceName.trim() }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof payload.error === "string" ? payload.error : "Workspace could not be saved.");
      setNotice({ message: "Workspace saved.", type: "success" });
      await onSaved();
    } catch (caught) {
      setNotice({ message: caught instanceof Error ? caught.message : "Workspace could not be saved.", type: "error" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      <form onSubmit={save} className="space-y-6">
        <NoticeBanner notice={notice} />
        <Field
          label="Workspace name"
          hint={account.workspace.canManage ? "Visible to everyone in the workspace." : "Only an owner or admin can rename the workspace."}
        >
          <input
            type="text"
            value={workspaceName}
            onChange={(event) => setWorkspaceName(event.target.value)}
            disabled={!account.workspace.canManage}
            maxLength={120}
            required
            className={inputClass}
          />
        </Field>
        <Field label="Your role">
          <input type="text" value={account.workspace.role} disabled readOnly className={inputClass} />
        </Field>
        {account.workspace.canManage && (
          <button
            type="submit"
            disabled={saving || workspaceName.trim().length === 0}
            className="rounded-lg bg-primary-700 px-5 py-3 text-sm font-semibold text-white hover:brightness-95 disabled:opacity-55"
          >
            {saving ? "Saving…" : "Save workspace"}
          </button>
        )}
      </form>

      <section aria-labelledby="members-title">
        <h2 id="members-title" className="font-display text-lg font-semibold text-ink">
          Members
        </h2>
        <div className="mt-4 overflow-x-auto rounded-xl border border-ink/15">
          <table className="w-full min-w-[480px] text-left text-sm">
            <caption className="sr-only">People with access to this workspace</caption>
            <thead className="border-b border-ink/15 bg-surface text-xs font-semibold text-ink-muted">
              <tr>
                <th scope="col" className="px-5 py-3">Person</th>
                <th scope="col" className="px-5 py-3">Role</th>
                <th scope="col" className="px-5 py-3">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10 bg-surface-raised">
              {account.workspace.members.map((member) => (
                <tr key={member.id}>
                  <th scope="row" className="px-5 py-3 font-medium text-ink">
                    {member.name ?? member.email}
                    {member.email !== member.name && <span className="block text-xs font-normal text-ink-muted">{member.email}</span>}
                  </th>
                  <td className="px-5 py-3 text-ink-muted">{member.role}</td>
                  <td className="px-5 py-3 text-ink-muted">{new Date(member.joinedAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs leading-5 text-ink-muted">
          Invitations are not available in this deployment because they require outbound email. Additional members are added by an
          administrator.
        </p>
      </section>
    </div>
  );
}

function PreferencesTab({ account, onSaved }: { account: Account; onSaved: () => Promise<void> }) {
  const [language, setLanguage] = useState(account.brand.language ?? "en");
  const [tone, setTone] = useState(account.brand.tone ?? "");
  const [ctaStyle, setCtaStyle] = useState(account.brand.ctaStyle ?? "");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const response = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brand: { language: language.trim(), tone: tone.trim(), ctaStyle: ctaStyle.trim() } }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof payload.error === "string" ? payload.error : "Preferences could not be saved.");
      setNotice({ message: "Generation defaults saved.", type: "success" });
      await onSaved();
    } catch (caught) {
      setNotice({ message: caught instanceof Error ? caught.message : "Preferences could not be saved.", type: "error" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <NoticeBanner notice={notice} />
      <p className="text-sm leading-6 text-ink-muted">
        These are the defaults every generation starts from for <span className="font-semibold text-ink">{account.brand.name}</span>.
        You can still override them per request.
      </p>
      <Field label="Default language" hint="An IETF language tag, for example en, en-GB, or hi.">
        <input
          type="text"
          value={language}
          onChange={(event) => setLanguage(event.target.value)}
          maxLength={16}
          className={inputClass}
        />
      </Field>
      <Field label="Default tone" hint="For example: warm and practical, or confident and concise.">
        <input type="text" value={tone} onChange={(event) => setTone(event.target.value)} maxLength={120} className={inputClass} />
      </Field>
      <Field label="Default call-to-action style" hint="For example: book a table, visit the site, send a DM.">
        <input
          type="text"
          value={ctaStyle}
          onChange={(event) => setCtaStyle(event.target.value)}
          maxLength={120}
          className={inputClass}
        />
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-primary-700 px-5 py-3 text-sm font-semibold text-white hover:brightness-95 disabled:opacity-55"
        >
          {saving ? "Saving…" : "Save defaults"}
        </button>
        <Link href="/dashboard/brand" className="text-sm font-semibold text-primary-700 underline underline-offset-2">
          Edit the full Brand Brain
        </Link>
      </div>
    </form>
  );
}
