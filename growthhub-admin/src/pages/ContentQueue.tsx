import { useEffect, useState, type FormEvent } from "react";
import { api, type ContentItem, type VasService, ApiError } from "../api/client";

const CATEGORIES = ["motivation", "productivity", "career", "learning", "finance"];

export function ContentQueue() {
  const [items, setItems] = useState<ContentItem[]>([]);
  const [services, setServices] = useState<VasService[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [actingOn, setActingOn] = useState<number | null>(null);

  const loadQueue = () => {
    api
      .pendingContent()
      .then(setItems)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Couldn't load the content queue."));
  };

  useEffect(() => {
    loadQueue();
    api.listServices().then(setServices).catch(() => undefined);
  }, []);

  const act = async (id: number, action: "approve" | "reject") => {
    setActingOn(id);
    try {
      if (action === "approve") await api.approveContent(id);
      else await api.rejectContent(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Action failed.");
    } finally {
      setActingOn(null);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Content queue</h1>
          <div className="subtitle">Draft new messages and review what's pending before it reaches subscribers</div>
        </div>
      </div>

      {error && <p className="error-text">{error}</p>}

      <NewContentForm services={services} onCreated={loadQueue} />

      <div className="panel">
        <div className="panel-header">
          <h2>{items.length} pending review</h2>
        </div>

        {items.length === 0 ? (
          <div className="empty-state">
            <div className="title">Queue is clear</div>
            <div>Nothing waiting on review right now.</div>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Category</th>
                <th>Message</th>
                <th>Source</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td style={{ textTransform: "capitalize" }}>{item.category ?? "—"}</td>
                  <td style={{ maxWidth: 420 }}>{item.message}</td>
                  <td>{item.is_ai_generated ? "AI draft" : "Manual"}</td>
                  <td>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        className="btn btn-approve"
                        disabled={actingOn === item.id}
                        onClick={() => act(item.id, "approve")}
                      >
                        Approve
                      </button>
                      <button
                        className="btn btn-reject"
                        disabled={actingOn === item.id}
                        onClick={() => act(item.id, "reject")}
                      >
                        Reject
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function NewContentForm({ services, onCreated }: { services: VasService[]; onCreated: () => void }) {
  const [serviceId, setServiceId] = useState<number | "">("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const remaining = 320 - message.length;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!serviceId) {
      setError("Choose which service this content belongs to.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await api.createContent({ serviceId: Number(serviceId), category, message });
      setMessage("");
      onCreated();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save this draft.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="panel" style={{ padding: 20, marginBottom: 20 }} onSubmit={submit}>
      <h2 style={{ marginBottom: 14 }}>New content draft</h2>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
        <div className="field" style={{ marginBottom: 0 }}>
          <label htmlFor="service">Service</label>
          <select
            id="service"
            className="input"
            value={serviceId}
            onChange={(e) => setServiceId(e.target.value ? Number(e.target.value) : "")}
          >
            <option value="">Select a service…</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.service_name}
              </option>
            ))}
          </select>
        </div>

        <div className="field" style={{ marginBottom: 0 }}>
          <label htmlFor="category">Category</label>
          <select id="category" className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c[0].toUpperCase() + c.slice(1)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field">
        <label htmlFor="message">Message (SMS-length, max 320 characters)</label>
        <textarea
          id="message"
          className="input"
          rows={3}
          maxLength={320}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          required
        />
        <div style={{ fontSize: 11.5, color: "var(--graphite-600)", marginTop: 4 }}>
          {remaining} characters left
        </div>
      </div>

      {error && <p className="error-text">{error}</p>}

      <button className="btn btn-primary" disabled={submitting}>
        {submitting ? "Saving…" : "Save as draft (pending review)"}
      </button>
    </form>
  );
}
