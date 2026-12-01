import { describe, expect, it } from "vitest";
import { proctoringInfo } from "../proctoring";
import { applicationTimeline } from "../timeline";
import { emptyApplication, type Application, type TrackerEvent } from "../types";

function app(over: Partial<Application> = {}): Application {
  return { ...emptyApplication("2026-11-05"), id: "app-1", company: "Acme", ...over };
}

function ev(over: Partial<TrackerEvent> = {}): TrackerEvent {
  return { id: Math.random().toString(36).slice(2), application_id: "app-1", event_date: "2026-11-05", kind: "Applied", details: "", ...over };
}

describe("applicationTimeline", () => {
  it("tells the key-email story in date order: applied, confirmation, assessment", () => {
    const a = app({ date_applied: "2026-11-01", role: "SWE Intern" });
    const events = [
      ev({ event_date: "2026-11-03", kind: "Assessment", details: "HackerRank invite" }),
      ev({ event_date: "2026-11-01", kind: "Applied", details: "Thanks for applying to Acme" }),
      ev({ event_date: "2026-11-08", kind: "Action done", details: "Finish the HackerRank" }),
    ];
    const t = applicationTimeline(a, events);
    expect(t.map((x) => x.label)).toEqual(["Applied", "Confirmation received", "Assessment received", "Assessment completed"]);
    expect(t.map((x) => x.date)).toEqual(["2026-11-01", "2026-11-01", "2026-11-03", "2026-11-08"]);
  });

  it("does not duplicate the applied milestone when creation and the applied date agree", () => {
    const a = app({ date_applied: "2026-11-01" });
    const t = applicationTimeline(a, [ev({ event_date: "2026-11-01", kind: "Applied", details: "SWE Intern" })]);
    expect(t).toHaveLength(1);
    expect(t[0].label).toBe("Applied");
  });

  it("ignores events that belong to other applications", () => {
    const a = app({ date_applied: "2026-11-01" });
    const t = applicationTimeline(a, [ev({ application_id: "other", kind: "Offer", details: "Offer letter" })]);
    expect(t.map((x) => x.label)).toEqual(["Applied"]);
  });
});

describe("proctoringInfo", () => {
  it("is null when no assessment is in play", () => {
    expect(proctoringInfo(app({ status: "Applied", action_needed: "Reply to the recruiter" }))).toBeNull();
  });

  it("reads explicit proctoring from the application text, with its signals", () => {
    const info = proctoringInfo(app({
      status: "OA Received",
      action_needed: "Finish the assessment",
      latest_update: "Proctored: webcam and microphone recorded, screen monitored, tab switches tracked",
    }));
    expect(info?.level).toBe("Proctored");
    expect(info?.signals).toEqual(expect.arrayContaining(["Webcam on", "Microphone recorded", "Screen recorded or monitored", "Tab switches tracked"]));
  });

  it("knows Glider proctors by default", () => {
    const info = proctoringInfo(app({ status: "OA Received", action_needed: "Complete the Glider assessment" }));
    expect(info?.level).toBe("Proctored");
    expect(info?.signals).toContain("Webcam on");
  });

  it("calls HackerRank monitored, not webcam proctored", () => {
    const info = proctoringInfo(app({ status: "OA Received", action_needed: "Finish the HackerRank" }));
    expect(info?.level).toBe("Monitored");
    expect(info?.summary).toMatch(/plagiarism/i);
  });

  it("says not stated when nothing on the application says either way", () => {
    const info = proctoringInfo(app({ status: "OA Received", action_needed: "Finish the assessment" }));
    expect(info?.level).toBe("Not stated");
    expect(info?.signals).toEqual([]);
  });
});
