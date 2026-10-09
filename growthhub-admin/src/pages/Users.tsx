import { useEffect, useState } from "react";
import { api, type AdminUserRecord, ApiError } from "../api/client";
import { SignalIndicator } from "../components/SignalIndicator";

const PAGE_SIZE = 20;

export function Users() {
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const load = (term: string, pageIndex: number) => {
    api
      .listUsers(term || undefined, PAGE_SIZE, pageIndex * PAGE_SIZE)
      .then(setUsers)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Couldn't load subscribers."));
  };

  useEffect(() => {
    load(search, page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const runSearch = () => {
    setPage(0);
    load(search, 0);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Subscribers</h1>
          <div className="subtitle">Search by phone number or name</div>
        </div>
      </div>

      <div style={{ marginBottom: 16, maxWidth: 320 }}>
        <input
          className="input"
          placeholder="e.g. 233241234567"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && runSearch()}
        />
      </div>

      {error && <p className="error-text">{error}</p>}

      <div className="panel">
        <div className="panel-header">
          <h2>Page {page + 1}</h2>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>
              Previous
            </button>
            <button
              className="btn"
              disabled={users.length < PAGE_SIZE}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        </div>

        {users.length === 0 ? (
          <div className="empty-state">
            <div className="title">No subscribers found</div>
            <div>Try a different phone number or name.</div>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Phone</th>
                <th>Name</th>
                <th>Category</th>
                <th>Status</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="mono">{u.phone_number}</td>
                  <td>{u.name ?? "—"}</td>
                  <td>{u.category ?? "—"}</td>
                  <td>
                    <SignalIndicator status={u.status} />
                  </td>
                  <td>{new Date(u.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
