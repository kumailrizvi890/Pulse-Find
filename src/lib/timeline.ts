import type { Application, ISODate, TrackerEvent } from "./types";

export interface TimelineEntry {
  date: ISODate;
  label: string;
  details: string;
}

const CONFIRMATION_WORDS = /thank|received|confirm|submitted|successfully applied/i;
const ASSESSMENT_WORDS = /assessment|hackerrank|codesignal|codility|glider|karat|challenge|\boa\b/i;

/**
 * The story of one application, told from its key emails: when you
 * applied, when the confirmation landed, when the assessment arrived,
 * and every status step after, each with its date. Built from the
 * recorded events plus the applied date, oldest first, so the History
 * section reads as a timeline instead of a raw event dump. Only what
 * the data supports is shown: a milestone appears only when an event
 * or the applied date backs it.
 */
export function applicationTimeline(
  app: Pick<Application, "id" | "date_applied" | "role">,
  events: TrackerEvent[],
): TimelineEntry[] {
  const entries: TimelineEntry[] = [];
  const mine = events
    .filter((e) => e.application_id === app.id)
    .slice()
    .sort((a, b) => a.event_date.localeCompare(b.event_date));

  let appliedShown = false;
  const pushApplied = (date: ISODate, details: string) => {
    if (appliedShown) return;
    appliedShown = true;
    entries.push({ date, label: "Applied", details });
  };

  if (app.date_applied) pushApplied(app.date_applied, app.role || "");

  for (const e of mine) {
    const kind = e.kind.trim();
    const details = e.details?.trim() ?? "";
    if (kind === "Applied") {
      if (CONFIRMATION_WORDS.test(details)) {
        entries.push({ date: e.event_date, label: "Confirmation received", details });
      } else if (!appliedShown) {
        pushApplied(e.event_date, details);
      } else if (e.event_date !== app.date_applied) {
        entries.push({ date: e.event_date, label: "Applied", details });
      }
      continue;
    }
    if (kind === "Assessment" || kind === "OA Received") {
      entries.push({ date: e.event_date, label: "Assessment received", details });
      continue;
    }
    if (kind === "OA Completed") {
      entries.push({ date: e.event_date, label: "Assessment completed", details });
      continue;
    }
    if (kind === "Interview invite" || kind === "Interview Invited") {
      entries.push({ date: e.event_date, label: "Interview invited", details });
      continue;
    }
    if (kind === "Action done") {
      entries.push({
        date: e.event_date,
        label: ASSESSMENT_WORDS.test(details) ? "Assessment completed" : "Marked done",
        details,
      });
      continue;
    }
    if (kind === "Reminder") {
      entries.push({ date: e.event_date, label: "Reminder received", details });
      continue;
    }
    if (kind === "Offer") {
      entries.push({ date: e.event_date, label: "Offer received", details });
      continue;
    }
    entries.push({ date: e.event_date, label: kind, details });
  }

  return entries.sort((a, b) => a.date.localeCompare(b.date));
}
