import { useCallback, useEffect, useState } from "react";

import { api, qs } from "lib/api.js";
import { naira } from "lib/payments.js";
import ConfirmModal from "components/ui/ConfirmModal.jsx";
import Pagination from "components/ui/Pagination.jsx";
import "styles/trainer.css";

const STATUS_LABEL = { pending: "Awaiting your confirmation", confirmed: "Enrolled", removed: "Removed", rejected: "Declined", refunded: "Refunded" };
const METHOD_LABEL = { paystack: "Paystack", bank_transfer: "Bank transfer", trainer: "Added by you", "": "Free" };

/** Post-Camp trainers: confirm bank-transfer payments, decline them, de-enrol (remove) and re-enrol corps members. */
export default function Enrollments() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filters, setFilters] = useState({ status: "", courseId: "", q: "" });
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(0);
  const [dialog, setDialog] = useState(null); // { kind: "remove" | "reject", row }
  const [reason, setReason] = useState("");

  const load = useCallback(async () => {
    try {
      setData(await api(`/trainer/enrollments/${qs({ ...filters, page, pageSize: 12 })}`));
      setError("");
    } catch (e) { setError(e.message); }
  }, [filters, page]);

  useEffect(() => { const t = setTimeout(load, filters.q ? 250 : 0); return () => clearTimeout(t); }, [load, filters.q]);

  const set = (k) => (e) => { setPage(1); setFilters((f) => ({ ...f, [k]: e.target.value })); };

  async function act(row, kind, body) {
    setBusy(row.id); setNotice(""); setError("");
    try {
      const r = await api(`/trainer/enrollments/${row.id}/${kind}/`, { method: "POST", body: body || {} });
      setNotice(r.message || (kind === "confirm" ? "Corps member enrolled." : "Done."));
      await load();
    } catch (e) { setError(e.message); } finally { setBusy(0); setDialog(null); setReason(""); }
  }

  const counts = data?.counts || {};
  return (
    <div className="tr-page">
      <div className="tr-head"><h2>Enrolments</h2></div>
      <p style={{ color: "var(--muted)", marginTop: -6 }}>
        Everyone enrolled in your Post-Camp courses. Confirm a direct bank transfer once the money reaches your account, or remove a corps member to end their access.
      </p>
      {error && <div className="inline-message inline-message--error">{error}</div>}
      {notice && <div className="inline-message inline-message--success" role="status">{notice}</div>}

      <div className="tr-head" style={{ gap: 8, flexWrap: "wrap" }}>
        <select value={filters.status} onChange={set("status")} aria-label="Filter by status">
          <option value="">All statuses</option>
          <option value="pending">Awaiting confirmation ({counts.pending ?? 0})</option>
          <option value="confirmed">Enrolled ({counts.confirmed ?? 0})</option>
          <option value="removed">Removed ({counts.removed ?? 0})</option>
          <option value="rejected">Declined ({counts.rejected ?? 0})</option>
        </select>
        <select value={filters.courseId} onChange={set("courseId")} aria-label="Filter by course">
          <option value="">All courses</option>
          {(data?.courses || []).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
        <input type="search" placeholder="Search name, email or course" value={filters.q} onChange={set("q")} aria-label="Search enrolments" />
      </div>

      {!data ? <div className="empty-state">Loading…</div> : data.enrollments.length === 0 ? (
        <div className="empty-state"><h3>No enrolments found</h3><p>Corps members appear here when they enrol in one of your Post-Camp courses.</p></div>
      ) : data.enrollments.map((r) => (
        <div key={r.id} className="tr-row">
          <div className="tr-row-main">
            <strong>{r.student.fullName}</strong>
            <small>{r.student.email}{r.student.phone ? ` · ${r.student.phone}` : ""}</small>
            <small>{r.course.title}{r.course.isPaid ? ` · ${naira(r.course.price)}` : " · Free"} · {METHOD_LABEL[r.paymentMethod] ?? r.paymentMethod}
              {Number(r.amountPaid) > 0 ? ` · paid ${naira(r.amountPaid)}` : ""}</small>
            {r.note && <small>Note: {r.note}</small>}
          </div>
          <div className="tr-actions">
            <span className={`tr-badge ${r.status === "confirmed" ? "tr-badge--ok" : r.status === "pending" ? "tr-badge--lock" : ""}`}>{STATUS_LABEL[r.status] || r.status}</span>
            {r.canConfirm && <button className="primary-button" disabled={busy === r.id} onClick={() => act(r, "confirm")}>{r.status === "pending" ? "Confirm payment" : "Re-enrol"}</button>}
            {r.canReject && <button className="ghost-button" disabled={busy === r.id} onClick={() => setDialog({ kind: "reject", row: r })}>Decline</button>}
            {r.canRemove && <button className="ghost-button" disabled={busy === r.id} onClick={() => setDialog({ kind: "remove", row: r })}>Remove</button>}
          </div>
        </div>
      ))}
      {data && <Pagination pagination={data.pagination} onPage={setPage} />}

      <ConfirmModal
        open={Boolean(dialog)}
        destructive
        title={dialog?.kind === "remove" ? `Remove ${dialog?.row.student.fullName}?` : "Decline this payment?"}
        message={dialog?.kind === "remove"
          ? "They lose access to the course immediately (their progress is kept if you re-enrol them). Money they paid is not refunded automatically — settle that with them directly."
          : "Use this only if the transfer did not arrive. The corps member is told it could not be confirmed."}
        onCancel={() => { setDialog(null); setReason(""); }}
        onConfirm={() => act(dialog.row, dialog.kind, { reason })}
        extra={<input type="text" maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (optional, shown to the corps member)" aria-label="Reason" style={{ width: "100%", marginBottom: 16 }} />}
      />
    </div>
  );
}
