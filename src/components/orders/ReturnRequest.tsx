"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { isEnabled } from "@/config/features";
import { NotAvailableYet } from "@/components/common/NotAvailableYet";
import { requestReturn } from "@/lib/api/orders";

export function ReturnRequest({ orderId, onDone }: { orderId: string; onDone?: () => void }) {
  const t = useTranslations("Customer.Orders");
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string>();
  const enabled = isEnabled("returns");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!enabled) return;
    setBusy(true);
    setError(undefined);
    try {
      await requestReturn(orderId, { reason, details: details.trim() });
      setSubmitted(true);
      onDone?.();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("submitReturnError"));
    } finally {
      setBusy(false);
    }
  }

  if (submitted) {
    return <p role="status" className="border border-line bg-surface p-5 text-sm">{t("returnRequestSubmitted")}</p>;
  }

  return (
    <div className="space-y-4">
      {!enabled && <NotAvailableYet title={t("notAvailableReturns")}>{t("contactToArrangeReturn")}</NotAvailableYet>}
      <form onSubmit={submit} className="space-y-4 border border-line bg-surface p-6">
        <h3 className="text-sm font-medium uppercase tracking-widest text-ink">{t("requestReturn")}</h3>
        <label className="block space-y-1 text-sm">
          {t("reason")}
          <select required disabled={!enabled || busy} value={reason} onChange={(e) => setReason(e.target.value)} className="field">
            <option value="">{t("selectReason")}</option>
            <option value="DEFECTIVE">{t("defective")}</option>
            <option value="NOT_AS_DESCRIBED">{t("notAsDescribed")}</option>
            <option value="CHANGED_MIND">{t("changedMind")}</option>
          </select>
        </label>
        <label className="block space-y-1 text-sm">
          {t("details")}
          <textarea required disabled={!enabled || busy} value={details} onChange={(e) => setDetails(e.target.value)} className="field min-h-24 py-3" />
        </label>
        {error && <p role="alert" className="text-sm text-out">{error}</p>}
        <button type="submit" disabled={!enabled || busy || !reason} className="btn btn-primary w-full disabled:opacity-50">
          {busy ? t("submitting") : t("submitReturn")}
        </button>
      </form>
    </div>
  );
}

export default ReturnRequest;
