import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef } from "react";
import { useTimelineStore } from "../store/timeline.store";

const CELEBRATED_KEY = "celebrated_milestones";

async function getCelebrated(): Promise<Set<string>> {
  try {
    const raw = await AsyncStorage.getItem(CELEBRATED_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

async function markCelebrated(key: string): Promise<void> {
  const set = await getCelebrated();
  set.add(key);
  await AsyncStorage.setItem(CELEBRATED_KEY, JSON.stringify([...set]));
}

export type CelebrationEvent =
  | { type: "first_task" }
  | { type: "milestone"; day: 30 | 60 | 90 }
  | { type: "high_priority"; taskTitle: string };

type CelebrationCallback = (event: CelebrationEvent) => void;

export function useCelebrations(onCelebrate: CelebrationCallback) {
  const items = useTimelineStore((s) => s.items);
  const prevDoneCount = useRef<number | null>(null);
  const cbRef = useRef(onCelebrate);

  useEffect(() => {
    cbRef.current = onCelebrate;
  }, [onCelebrate]);

  useEffect(() => {
    const completed = items.filter((i) => i.status === "completed");
    const count = completed.length;

    if (prevDoneCount.current === null) {
      prevDoneCount.current = count;
      return;
    }

    if (count <= prevDoneCount.current) {
      prevDoneCount.current = count;
      return;
    }

    prevDoneCount.current = count;

    void (async () => {
      const celebrated = await getCelebrated();

      // First task ever
      if (count === 1 && !celebrated.has("first_task")) {
        await markCelebrated("first_task");
        cbRef.current({ type: "first_task" });
        return;
      }

      // High-priority deadline completion
      const lastCompleted = completed[completed.length - 1];
      if (
        lastCompleted &&
        lastCompleted.priority === "high" &&
        lastCompleted.deadlineType === "hard" &&
        !celebrated.has(`hp_${lastCompleted.key}`)
      ) {
        await markCelebrated(`hp_${lastCompleted.key}`);
        cbRef.current({
          type: "high_priority",
          taskTitle: lastCompleted.title,
        });
        return;
      }

      // Day milestones based on arrival date
      const profile = (
        await import("../store/profile.store")
      ).useProfileStore.getState().profile;
      if (!profile?.arrivalDate) return;

      const daysSince = Math.floor(
        (Date.now() - new Date(profile.arrivalDate).getTime()) / 86_400_000,
      );

      for (const day of [30, 60, 90] as const) {
        const key = `milestone_${day}`;
        if (daysSince >= day && !celebrated.has(key)) {
          await markCelebrated(key);
          cbRef.current({ type: "milestone", day });
          return;
        }
      }
    })();
  }, [items]);
}
