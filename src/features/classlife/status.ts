/** The five steps of class work, in the words a child sees. */
export type WorkStatus = "New" | "In progress" | "Handed in" | "Reviewed" | "Completed" | "Closed";
export function workStatus(a: { status: string }, sub?: { graded_at: string | null; completed_at: string | null } | null, draft = false): WorkStatus {
  if (sub) return sub.completed_at ? "Completed" : sub.graded_at ? "Reviewed" : "Handed in";
  if (a.status !== "published") return "Closed";
  return draft ? "In progress" : "New";
}
export const STATUS_STYLE: Record<WorkStatus, string> = {
  New: "bg-[#C3DAFF]", "In progress": "bg-[#FFE08A]", "Handed in": "bg-[#E4DBFF]", Reviewed: "bg-gold", Completed: "bg-[#B9F0D2]", Closed: "bg-line",
};
