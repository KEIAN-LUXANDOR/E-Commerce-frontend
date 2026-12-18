"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ApiError } from "@/lib/api/client";
import { decideSeller, getApplication, listSellers } from "@/lib/api/sellers";
import { sessionStore } from "@/lib/session";
import { allowedDecisions, sellerStatuses, type Decision, type Seller, type SellerPage, type SellerStatus } from "@/lib/types/seller";

const field = "rounded border border-line-strong bg-white px-3 py-2 text-sm";
const button = "rounded border border-line-strong px-4 py-2 text-sm font-medium hover:bg-stone disabled:opacity-50";
const primary = "rounded bg-ink px-4 py-2 text-sm text-white hover:bg-loupe disabled:opacity-50";
const labels = { approve: "Approve", reject: "Reject", suspend: "Suspend" };
const date = (value: string) => new Date(value).toLocaleString();

function message(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 403) return "Only administrators can review sellers.";
    if (error.status === 401) return "Your session expired. Sign in again.";
    return error.fieldErrors.note || error.detail || error.message;
  }
  return error instanceof Error ? error.message : "Could not load the application. Try again.";
}

export default function SellersPage() {
  const { user, status } = sessionStore.useSession();
  if (status === "loading") return <p role="status">Checking access…</p>;
  if (user?.role !== "ADMIN") return <p>Only administrators can review sellers.</p>;
  return <Applications />;
}

function Applications() {
  const [filter, setFilter] = useState<{ q: string; status: SellerStatus | ""; page: number }>({ q: "", status: "", page: 0 });
  const [refresh, setRefresh] = useState(0);
  const [selected, setSelected] = useState("");
  const [notice, setNotice] = useState("");
  const [result, setResult] = useState<SellerPage>();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    listSellers(filter, signal).then(data => {
      if (signal.aborted) return;
      if (filter.page && filter.page >= data.totalPages) {
        setFilter({ ...filter, page: Math.max(0, data.totalPages - 1) });
      } else setResult(data);
    }).catch(err => { if (!signal.aborted) setError(message(err)); });
    return () => controller.abort();
  }, [filter, refresh]);

  function reload() {
    setError("");
    setResult(undefined);
    setRefresh(n => n + 1);
  }

  function change(next: Partial<typeof filter>) {
    setSelected("");
    setNotice("");
    setResult(undefined);
    setError("");
    setFilter({ ...filter, page: 0, ...next });
  }

  return (
    <div className="min-w-0 space-y-6">
      <h1 className="font-serif text-4xl">Seller applications</h1>
      <form onSubmit={event => {
        event.preventDefault();
        change({ q: String(new FormData(event.currentTarget).get("q") ?? "") });
      }}>
        <fieldset disabled={saving} className="flex flex-wrap gap-3">
          <input name="q" type="search" aria-label="Business name or email" placeholder="Business name or email" className={field + " min-w-0 flex-1"} />
          <select aria-label="Application status" className={field} value={filter.status}
            onChange={event => change({ status: event.target.value as SellerStatus | "" })}>
            <option value="">All statuses</option>
            {sellerStatuses.map(status => <option key={status}>{status}</option>)}
          </select>
          <button className={primary}>Search</button>
        </fieldset>
      </form>
      {notice && <p role="status" className="bg-stone p-4">{notice}</p>}
      {selected && <Review key={selected} id={selected} saving={saving} setSaving={setSaving}
        close={() => setSelected("")} refresh={reload} done={updated => {
          setSelected("");
          setNotice(updated.businessName + " · " + updated.status);
          reload();
        }} />}
      {error ? <p role="alert">{error} <button className={button} onClick={reload}>Retry</button></p> :
        !result ? <p role="status">Loading applications…</p> :
        !result.items.length ? <p>No matching applications.</p> : <>
          <div className="overflow-x-auto rounded border border-line bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone"><tr>{["Business", "Email verified", "Status", "Applied", "Action"].map(col =>
                <th key={col} className="p-4">{col}</th>)}</tr></thead>
              <tbody>{result.items.map(row => <tr key={row.id} className="border-t border-line">
                <td className="max-w-xs break-words p-4"><strong>{row.businessName}</strong><br />{row.email}</td>
                <td className="p-4">{row.emailVerified ? "Yes" : "No"}</td>
                <td className="p-4">{row.status}</td>
                <td className="p-4">{date(row.appliedAt)}</td>
                <td className="p-4"><button disabled={saving} className={button} onClick={() => {
                  setSelected(row.id);
                  setNotice("");
                  window.scrollTo({ top: 0 });
                }}>Review</button></td>
              </tr>)}</tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <button className={button} disabled={saving || !filter.page} onClick={() => change({ page: filter.page - 1 })}>Previous</button>
            <span>{result.totalItems} applications · Page {result.page + 1} of {result.totalPages}</span>
            <button className={button} disabled={saving || filter.page + 1 >= result.totalPages} onClick={() => change({ page: filter.page + 1 })}>Next</button>
          </div>
        </>}
    </div>
  );
}

function Review({ id, close, refresh, done, saving, setSaving }: {
  id: string; close: () => void; refresh: () => void; done: (seller: Seller) => void;
  saving: boolean; setSaving: (value: boolean) => void;
}) {
  const [seller, setSeller] = useState<Seller>();
  const [action, setAction] = useState<Decision>();
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    getApplication(id, signal).then(data => { if (!signal.aborted) setSeller(data); })
      .catch(err => { if (!signal.aborted) setError(message(err)); });
    return () => controller.abort();
  }, [id, attempt]);

  async function confirm(event: FormEvent) {
    event.preventDefault();
    if (!action || saving) return;
    setSaving(true);
    setError("");
    try {
      done(await decideSeller(id, action, note));
    } catch (err) {
      setError(message(err));
      if (err instanceof ApiError && err.status === 409) {
        setSeller(undefined);
        setAction(undefined);
        setNote("");
        setAttempt(n => n + 1);
        refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-label="Application details" className="space-y-4 rounded border border-line bg-white p-5">
      <div className="flex justify-between gap-3">
        <h2 className="min-w-0 break-words font-serif text-3xl">{seller?.businessName ?? "Application"}</h2>
        <button className={button} disabled={saving} onClick={close}>Close</button>
      </div>
      {error && <p role="alert" className="text-out">{error}</p>}
      {!seller ? error ? <button className={button} onClick={() => {
        setError("");
        setAttempt(n => n + 1);
      }}>Reload details</button> : <p>Loading details…</p> : <>
        <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries({
            Status: seller.status, Contact: seller.fullName, Email: seller.email,
            "Email verified": seller.emailVerified ? "Yes" : "No", Phone: seller.phone,
            Country: seller.country, City: seller.city, GST: seller.gstNumber, Website: seller.website,
            About: seller.about, Applied: date(seller.appliedAt), Reviewed: seller.reviewedAt && date(seller.reviewedAt),
            "Previous note": seller.reviewNote,
          }).map(([key, value]) => <div key={key}><dt className="text-slate">{key}</dt>
            <dd className="whitespace-pre-wrap break-words">{value || "—"}</dd></div>)}
        </dl>
        {!action && !seller.emailVerified && seller.status !== "APPROVED" && (
          <div className="space-y-2 text-sm">
            <p>Email verification is required before approval.</p>
            <button className={button} disabled={saving} onClick={() => {
              setError("");
              setSeller(undefined);
              setAction(undefined);
              setNote("");
              setAttempt(n => n + 1);
              refresh();
            }}>Refresh verification status</button>
          </div>
        )}
        {!action ? <div className="flex gap-3">{allowedDecisions(seller).map(choice =>
          <button key={choice} className={button} onClick={() => {
            setError("");
            setAction(choice);
          }}>{labels[choice]}</button>)}</div> :
          <form onSubmit={confirm} className="space-y-3 border-t border-line pt-4">
            <p className="break-words font-medium">{labels[action]} {seller.businessName}?</p>
            <label className="block text-sm">
              Note to seller ({action === "approve" ? "optional" : "required"}). The seller will see this message.
              <textarea className={field + " mt-2 block w-full"} value={note} maxLength={500} rows={3}
                disabled={saving} required={action !== "approve"} onChange={event => setNote(event.target.value)} />
            </label>
            <div className="flex gap-3">
              <button className={primary} disabled={saving || (action !== "approve" && !note.trim())}>
                {saving ? "Saving…" : "Confirm " + action}
              </button>
              <button type="button" className={button} disabled={saving} onClick={() => {
                setAction(undefined);
                setNote("");
                setError("");
              }}>Cancel</button>
            </div>
          </form>}
      </>}
    </section>
  );
}
