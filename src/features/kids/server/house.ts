"use server";
import { getViewer } from "@/lib/auth/viewer";
import { supabaseServer } from "@/lib/supabase/server";
import { longDate, todayIn, upcomingSince } from "@/lib/time";
import { BOOKS, refLabel } from "@/features/bible/books";
import { workStatus } from "@/features/classlife/status";
import type { Day, House, Notice } from "@/features/kids/house";

/** Everything My House shows, for the signed-in child only. */
export async function getHouse(slug: string): Promise<House | null> {
  const viewer = await getViewer();
  if (viewer.kind !== "kid" || viewer.org.slug !== slug) return null;
  const supabase = await supabaseServer(), kid = viewer.kid.id;
  const { data: org } = await supabase.from("organizations").select("faith_mode, kind, timezone").eq("id", viewer.org.id).single();
  if (!org) return null;
  const tz = org.timezone, today = todayIn(tz);
  const [{ data: news }, { data: work }, { data: subs }, { data: drafts }, { data: events }, { data: notes }, { data: place }, { data: plans }, { data: days }, { data: read }] = await Promise.all([
    supabase.from("announcements").select("id, title, body, created_at").order("created_at", { ascending: false }).limit(6),
    supabase.from("assignments").select("id, title, due_date, status, created_at").eq("status", "published").order("created_at", { ascending: false }).limit(20),
    supabase.from("submissions").select("assignment_id, graded_at, completed_at").eq("kid_id", kid),
    supabase.from("work_drafts").select("assignment_id"),
    supabase.from("events").select("id, title, starts_at, location").gte("starts_at", upcomingSince()).order("starts_at").limit(12),
    supabase.from("notifications").select("id, title, body, link, created_at").is("read_at", null).in("kind", ["message", "graded", "certificate", "star", "concern_reply"]).order("created_at", { ascending: false }).limit(6),
    supabase.from("bible_places").select("book, chapter").eq("kid_id", kid).maybeSingle(),
    supabase.from("reading_plans").select("id, title").order("created_at"),
    supabase.from("reading_plan_days").select("id, plan_id, day, reference").order("day"),
    supabase.from("reading_progress").select("day_id, read_at").eq("kid_id", kid).order("read_at", { ascending: false }),
  ]);
  const sub = new Map((subs ?? []).map((s) => [s.assignment_id, s])), draft = new Set((drafts ?? []).map((d) => d.assignment_id));
  const todo = (work ?? []).map((w) => ({ ...w, step: workStatus(w, sub.get(w.id), draft.has(w.id)) })).filter((w) => w.step !== "Completed");
  const waiting = todo.filter((w) => w.step === "New" || w.step === "In progress");

  const notices: Notice[] = [
    ...(news ?? []).map((n) => ({ id: n.id, kind: "class" as const, title: n.title, body: n.body, when: n.created_at, path: "class" })),
    ...(notes ?? []).map((n) => ({ id: n.id, kind: "news" as const, title: n.title, body: n.body, when: n.created_at, path: (n.link ?? "").split("/").slice(3).join("/") || "alerts" })),
    ...waiting.map((w) => ({ id: w.id, kind: "work" as const, title: w.title, body: w.due_date ? `Due ${dayLabel(w.due_date, today)}` : "Class work", when: w.created_at, path: "class" })),
  ].sort((a, b) => b.when.localeCompare(a.when)).slice(0, 8);

  const onDay = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date(iso));
  const list: Day[] = [
    ...(events ?? []).map((e) => ({ id: e.id, date: onDay(e.starts_at), label: "", title: e.title, detail: [new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: tz }).format(new Date(e.starts_at)), e.location].filter(Boolean).join(", "), path: "events" })),
    ...waiting.filter((w) => w.due_date && w.due_date >= today).map((w) => ({ id: w.id, date: w.due_date!, label: "", title: w.title, detail: "Class work to hand in", path: "class" })),
  ].map((d) => ({ ...d, label: dayLabel(d.date, today) })).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 10);

  // the plan they read last, or the first one they have not finished
  const seen = new Set((read ?? []).map((r) => r.day_id)), lastPlan = (days ?? []).find((d) => d.id === read?.[0]?.day_id)?.plan_id;
  const order = [...(plans ?? [])].sort((a, b) => Number(b.id === lastPlan) - Number(a.id === lastPlan));
  let reading: House["desk"]["reading"] = null;
  if (org.faith_mode) for (const p of order) { const next = (days ?? []).find((d) => d.plan_id === p.id && !seen.has(d.id)); if (next) { reading = { title: `${p.title}, day ${next.day}`, reference: next.reference, dayId: next.id }; break; } }
  return {
    faith: org.faith_mode, home: org.kind === "home", notices, days: list,
    desk: { place: org.faith_mode && place && BOOKS[place.book - 1] ? refLabel({ book: place.book - 1, chapter: place.chapter }) : null, reading, work: todo.slice(0, 4).map((w) => ({ title: w.title, status: w.step })) },
  };
}

function dayLabel(date: string, today: string): string {
  const gap = Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000);
  return gap === 0 ? "Today" : gap === 1 ? "Tomorrow" : longDate(date);
}
