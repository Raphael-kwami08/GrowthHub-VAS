type Status = "active" | "pending" | "suspended" | "cancelled";

/**
 * Renders subscription/delivery status as three bars, mirroring a phone
 * signal-strength icon - a deliberate nod to the fact every one of these
 * users is reachable only through a phone signal in the first place.
 * Height/color together encode health so a status column reads at a glance.
 */
export function SignalIndicator({ status }: { status: Status | string }) {
  const normalized = (["active", "pending", "suspended", "cancelled"] as const).includes(status as Status)
    ? (status as Status)
    : "cancelled";

  return (
    <span style={{ display: "inline-flex", alignItems: "center" }}>
      <span className={`signal ${normalized}`}>
        <span />
        <span />
        <span />
      </span>
      <span className="status-label">{normalized}</span>
    </span>
  );
}
