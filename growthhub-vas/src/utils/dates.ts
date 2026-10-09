export function addCycle(from: Date, cycle: "daily" | "weekly" | "monthly"): Date {
  const next = new Date(from);
  if (cycle === "daily") next.setDate(next.getDate() + 1);
  else if (cycle === "weekly") next.setDate(next.getDate() + 7);
  else next.setMonth(next.getMonth() + 1);
  return next;
}
