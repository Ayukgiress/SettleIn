import { caBcPack } from "@settlein/country-packs";
import type { UserProfile } from "../store/profile.store";
import type { TimelineEntry } from "../store/timeline.store";

/**
 * Set to false when a real backend is available. In demo mode the API client
 * returns local data and the navigation guard skips auth/onboarding so every
 * screen can be reviewed offline.
 */
export const DEMO_MODE = false;

export const demoProfile: UserProfile = {
  id: "demo-user-1",
  email: "demo@settlein.ca",
  name: "Alex Demo",
  country: "CA",
  region: "lower-mainland",
  arrivalDate: new Date().toISOString().slice(0, 10),
  status: "just_arrived",
  permitType: "work_permit",
  language: "en",
};

export const demoTimeline: TimelineEntry[] = caBcPack.items.map((item) => ({
  key: item.key,
  title: item.title.en,
  titleFr: item.title.fr,
  description: item.steps?.[0]?.en ?? "",
  category: item.module,
  priority: (item.priority ?? "medium") as "high" | "medium" | "low",
  status: "pending",
  dueDate: new Date(Date.now() + item.due_offset_days * 86400000).toISOString(),
  dayOffset: item.due_offset_days,
  deadlineType: (item.deadline_type ?? "whenever") as
    | "hard"
    | "recommended"
    | "whenever",
}));

export interface DemoChatResponse {
  answer: string;
  sources: string[];
  fallback: boolean;
  answerKind: "verified" | "suggestion" | "unknown";
  packVerifiedOn?: string;
}

export function demoChatResponse(message: string): DemoChatResponse {
  const m = message.toLowerCase();
  if (m.includes("sin") || m.includes("social insurance")) {
    return {
      answer:
        "Apply for your SIN online at Service Canada or in person at a Service Canada Centre. You need one primary ID (PR card, COPR, or permit) and one secondary ID (valid passport or Canadian government ID).",
      sources: [
        "https://www.canada.ca/en/employment-social-development/services/sin/required-documents.html",
      ],
      fallback: false,
      answerKind: "verified",
      packVerifiedOn: caBcPack.generated_on,
    };
  }
  return {
    answer:
      "I don't have enough verified information to answer this confidently.",
    sources: ["https://www.canada.ca/"],
    fallback: true,
    answerKind: "unknown",
    packVerifiedOn: caBcPack.generated_on,
  };
}

const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms));

export async function demoApiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  await delay();

  if (path === "/auth/login" || path === "/auth/register") {
    return {
      token: "demo-token",
      refreshToken: "demo-refresh",
      user: demoProfile,
    } as T;
  }
  if (path === "/auth/logout") return undefined as T;
  if (path.startsWith("/packs/")) return caBcPack as T;
  if (path === "/me/profile") return demoProfile as T;
  if (path === "/me/timeline") {
    return { items: demoTimeline, arrivalDate: demoProfile.arrivalDate } as T;
  }
  if (path === "/me/push-token") return undefined as T;

  if (path === "/me/sync") return undefined as T;
  if (path === "/analytics/events") return { ok: true } as T;
  if (path === "/chat/ask") {
    let message = "";
    try {
      message =
        (JSON.parse((options.body as string) ?? "{}") as { message?: string })
          .message ?? "";
    } catch {
      // ignore
    }
    return demoChatResponse(message) as T;
  }
  if (path === "/chat/history") return { messages: [] } as T;

  throw new Error(`Demo: no mock for ${path}`);
}
