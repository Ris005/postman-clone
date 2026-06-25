"use client";

import type { AuthType, RequestSpec } from "@/lib/types";

interface Props {
  request: RequestSpec;
  onPatch: (patch: Partial<RequestSpec>) => void;
}

const AUTH_LABELS: Record<AuthType, string> = {
  none: "No Auth",
  bearer: "Bearer Token",
  basic: "Basic Auth",
};

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <label className="flex items-center gap-3">
      <span className="w-24 shrink-0 text-right text-xs text-pm-muted">{label}</span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="flex-1 rounded border border-pm-border bg-pm-bg px-2.5 py-1.5 font-mono text-xs text-pm-text focus:border-pm-orange"
      />
    </label>
  );
}

export function AuthEditor({ request, onPatch }: Props) {
  const authType = request.auth_type;
  const setAuth = (patch: Record<string, string>) =>
    onPatch({ auth: { ...request.auth, ...patch } });

  return (
    <div className="max-w-2xl space-y-4 p-4">
      <label className="flex items-center gap-3">
        <span className="w-24 shrink-0 text-right text-xs text-pm-muted">Type</span>
        <select
          value={authType}
          onChange={(e) => onPatch({ auth_type: e.target.value as AuthType })}
          className="rounded border border-pm-border bg-pm-bg px-2.5 py-1.5 text-xs text-pm-text focus:border-pm-orange"
        >
          {(Object.keys(AUTH_LABELS) as AuthType[]).map((t) => (
            <option key={t} value={t}>
              {AUTH_LABELS[t]}
            </option>
          ))}
        </select>
      </label>

      {authType === "none" && (
        <p className="pl-[7.5rem] text-xs text-pm-faint">
          This request does not use any authorization.
        </p>
      )}

      {authType === "bearer" && (
        <Field
          label="Token"
          value={request.auth.token ?? ""}
          onChange={(v) => setAuth({ token: v })}
          placeholder="{{token}} or a literal token"
        />
      )}

      {authType === "basic" && (
        <div className="space-y-3">
          <Field
            label="Username"
            value={request.auth.username ?? ""}
            onChange={(v) => setAuth({ username: v })}
          />
          <Field
            label="Password"
            value={request.auth.password ?? ""}
            onChange={(v) => setAuth({ password: v })}
          />
        </div>
      )}
    </div>
  );
}
