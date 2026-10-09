import { useEffect, useState } from "react";
import {
  api,
  type AnalyticsOverview,
  type DailyStat,
  ApiError,
} from "../api/client";
import { BarChart } from "../components/BarChart";
import { Reveal } from "../components/Reveal";

export function Dashboard() {
  const [data, setData] = useState<AnalyticsOverview | null>(null);
  const [daily, setDaily] = useState<DailyStat[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .analyticsOverview()
      .then(setData)
      .catch((err) =>
        setError(
          err instanceof ApiError ? err.message : "Couldn't load analytics.",
        ),
      );
    api
      .dailyStats(7)
      .then(setDaily)
      .catch(() => undefined);
  }, []);

  const dayLabel = (iso: string) =>
    new Date(iso).toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
    });
  const revenueBars =
    daily?.map((d) => ({ label: dayLabel(d.day), value: Number(d.revenue) })) ??
    [];

  const categoryBars =
    data?.categories.map((c) => ({
      label: capitalize(c.category),
      value: Number(c.count),
    })) ?? [];

  const statusBars = data
    ? [
        { label: "Active", value: Number(data.subscribers.active) },
        { label: "Suspended", value: Number(data.subscribers.suspended) },
        { label: "Cancelled", value: Number(data.subscribers.cancelled) },
      ]
    : [];

  const deliveryBars = data
    ? [
        { label: "Delivered", value: Number(data.delivery.sent) },
        { label: "Failed", value: Number(data.delivery.failed) },
      ]
    : [];

  return (
    <div>
      <Reveal>
        <div className="page-header">
          <h1>Hi admin, welcome</h1>
          <div className="subtitle">
            Subscribers, revenue, and delivery health for the AI Assistant
            service
          </div>
        </div>
      </Reveal>

      {error && <p className="error-text">{error}</p>}

      {data && (
        <Reveal>
          <div className="stat-grid">
            <div className="stat-card tone-blue">
              <div className="label">ACTIVE SUBSCRIBERS</div>
              <div className="value">{data.subscribers.active}</div>
            </div>

            <div className="stat-card tone-green">
              <div className="label">REVENUE THIS MONTH</div>
              <div className="value">
                {data.revenue.month}
                <span className="value-suffix">GHS</span>
              </div>
            </div>

            <div className="stat-card tone-orange">
              <div className="label">SMS DELIVERY (7D)</div>
              <div className="value">
                {data.delivery.sent}
                <span className="value-suffix">
                  / {data.delivery.failed} failed
                </span>
              </div>
            </div>
          </div>
        </Reveal>
      )}

      {data && daily && (
        <Reveal delay={80}>
          <div className="dash-grid">
            <div className="dash-card">
              <div className="dash-card-header">
                <h2>Subscribers by Category</h2>
                <span className="kebab">
                  <span />
                  <span />
                  <span />
                </span>
              </div>
              <div className="dash-card-body">
                <BarChart data={categoryBars} color="var(--accent)" />
              </div>
            </div>

            <div className="dash-card">
              <div className="dash-card-header">
                <h2>Subscribers by Status</h2>
                <span className="kebab">
                  <span />
                  <span />
                  <span />
                </span>
              </div>
              <div className="dash-card-body">
                <BarChart data={statusBars} color="var(--signal)" />
              </div>
            </div>

            <div className="dash-card">
              <div className="dash-card-header">
                <h2>Day wise Revenue (last 7 days)</h2>
                <span className="kebab">
                  <span />
                  <span />
                  <span />
                </span>
              </div>
              <div className="dash-card-body">
                <BarChart data={revenueBars} color="var(--signal)" />
              </div>
            </div>

            <div className="dash-card">
              <div className="dash-card-header">
                <h2>SMS Delivery Status (7d)</h2>
                <span className="kebab">
                  <span />
                  <span />
                  <span />
                </span>
              </div>
              <div className="dash-card-body">
                <BarChart data={deliveryBars} color="var(--accent)" />
              </div>
            </div>
          </div>
        </Reveal>
      )}

      {!data && !error && <p className="subtitle">Loading…</p>}
    </div>
  );
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
