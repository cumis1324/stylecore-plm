"use client";

import { useActionState } from "react";
import {
  createApiKeyAction, createWebhookAction, type CreateKeyState, type CreateWebhookState,
} from "@/app/actions/apikeys";
import { WEBHOOK_EVENTS } from "@/lib/webhook-events";
import { Field, inputCls } from "@/components/ui";

const EVENT_LABELS: Record<string, string> = {
  "style.created": "Style created",
  "style.status_changed": "Style status changed",
  "sample.status_changed": "Sample status changed",
  "po.created": "Purchase order created",
};

function ShowOnce({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="mb-4 rounded-lg bg-amber-50 px-3 py-3 ring-1 ring-inset ring-amber-200">
      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-amber-700">{label}</p>
      <p className="break-all rounded bg-white px-2 py-1.5 font-mono text-sm text-slate-900 ring-1 ring-inset ring-amber-200">{value}</p>
      <p className="mt-1.5 text-xs text-amber-700">{note}</p>
    </div>
  );
}

export function CreateApiKeyForm() {
  const [state, action, pending] = useActionState<CreateKeyState, FormData>(createApiKeyAction, {});
  return (
    <div>
      {state.plaintext && (
        <ShowOnce
          label="Your new API key — copy it now"
          value={state.plaintext}
          note="This is the only time the full key is shown. Store it in your secret manager; we keep only a hash."
        />
      )}
      {state.error && <p className="mb-3 text-sm text-rose-600">{state.error}</p>}
      <form action={action} className="flex items-end gap-2">
        <div className="flex-1">
          <Field label="Key name">
            <input name="name" required placeholder="e.g. ERP integration" className={inputCls} />
          </Field>
        </div>
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          {pending ? "Creating…" : "Create key"}
        </button>
      </form>
    </div>
  );
}

export function CreateWebhookForm() {
  const [state, action, pending] = useActionState<CreateWebhookState, FormData>(createWebhookAction, {});
  return (
    <div>
      {state.secret && (
        <ShowOnce
          label="Webhook signing secret — copy it now"
          value={state.secret}
          note="Shown only once. Verify deliveries with it: HMAC-SHA256 hex of the raw body, sent in the X-StyleCore-Signature header."
        />
      )}
      {state.error && <p className="mb-3 text-sm text-rose-600">{state.error}</p>}
      <form action={action} className="space-y-3">
        <Field label="Receiver URL">
          <input name="url" required placeholder="https://example.com/hooks/stylecore" className={inputCls} />
        </Field>
        <fieldset>
          <legend className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">Events</legend>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {WEBHOOK_EVENTS.map((e) => (
              <label key={e} className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" name="events" value={e} defaultChecked className="h-4 w-4 rounded border-slate-300" />
                {EVENT_LABELS[e]} <span className="font-mono text-xs text-slate-400">{e}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          {pending ? "Creating…" : "Create webhook"}
        </button>
      </form>
    </div>
  );
}
