import { isAssessmentAction } from "./metrics";
import type { Application } from "./types";

export interface ProctoringInfo {
  level: "Proctored" | "Monitored" | "Not stated";
  summary: string;
  signals: string[];
}

const SIGNAL_RULES: { re: RegExp; label: string }[] = [
  { re: /webcam|camera/, label: "Webcam on" },
  { re: /microphone|\bmic\b|audio/, label: "Microphone recorded" },
  { re: /screen (is )?(recorded|monitored|shared)|screen recording|screen monitoring/, label: "Screen recorded or monitored" },
  { re: /tab switch|switching tabs|leaving the (test|tab)/, label: "Tab switches tracked" },
  { re: /face|facial/, label: "Face tracked in frame" },
  { re: /photo id|government id|id check|identity verification/, label: "ID check" },
  { re: /paste|typing patterns/, label: "Paste and typing monitored" },
  { re: /plagiarism|similarity|ai[- ]use|ai tools/, label: "AI-use and plagiarism checks" },
];

/**
 * How much proctoring to expect for this application's assessment,
 * read from what is actually written on the application: the invite
 * wording captured in the latest update, the action text, and the
 * summary. Explicit instructions on the application always win. When
 * the text only names a platform, the level is that platform's usual
 * setup and the summary says so. When nothing is written down, the
 * level is "Not stated" rather than a guess presented as fact.
 * Returns null when no assessment is in play for this application.
 */
export function proctoringInfo(
  app: Pick<Application, "status" | "action_needed" | "latest_update" | "notes">,
): ProctoringInfo | null {
  const hasAssessment =
    app.status === "OA Received" || app.status === "OA Completed" || isAssessmentAction(app as Application);
  if (!hasAssessment) return null;

  const text = `${app.action_needed} ${app.latest_update} ${app.notes}`.toLowerCase();
  const signals = SIGNAL_RULES.filter((s) => s.re.test(text)).map((s) => s.label);

  if (/proctor/.test(text)) {
    return {
      level: "Proctored",
      summary:
        "The instructions on this application say this assessment is proctored. Set up before you start: quiet room, webcam and mic working, face in frame, one sitting with no pausing.",
      signals,
    };
  }
  if (/glider/.test(text)) {
    return {
      level: "Proctored",
      summary:
        "This runs on Glider, which proctors by default: video and audio are recorded, your screen is monitored, and face and tab switches are tracked. One attempt, one sitting.",
      signals: signals.length ? signals : ["Webcam on", "Microphone recorded", "Screen recorded or monitored", "Tab switches tracked"],
    };
  }
  if (/hackerrank/.test(text)) {
    return {
      level: "Monitored",
      summary:
        "This runs on HackerRank. Webcam proctoring is not part of its standard setup unless the company turns it on; expect AI plagiarism analysis of your code and a single sitting with no pausing.",
      signals: signals.length ? signals : ["AI-use and plagiarism checks"],
    };
  }
  if (/codesignal|code signal/.test(text)) {
    return {
      level: "Monitored",
      summary:
        "This runs on CodeSignal. Expect paste activity, typing patterns, and solution similarity to be monitored, and AI tools to be off limits. Webcam proctoring only applies if the invite says so.",
      signals: signals.length ? signals : ["Paste and typing monitored", "AI-use and plagiarism checks"],
    };
  }
  if (signals.length > 0) {
    return {
      level: "Monitored",
      summary: "The instructions on this application mention the checks listed below, even though they never use the word proctored.",
      signals,
    };
  }
  return {
    level: "Not stated",
    summary:
      "Nothing on this application states the proctoring either way. Read the invite once before you start, and expect one sitting, no pausing, and no AI tools unless it says otherwise.",
    signals: [],
  };
}
