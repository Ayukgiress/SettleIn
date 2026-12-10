import { askChat } from "../api/chat";
import type { SyncResponse } from "../api/timeline";
import { syncTimeline } from "../api/timeline";
import { useChatStore } from "../store/chat.store";
import { useOutboxStore } from "../store/outbox.store";
import { useSettingsStore } from "../store/settings.store";
import { useTimelineStore } from "../store/timeline.store";
import { flushDocumentUploadOutbox } from "./documents";

export type SyncChange = {
  type: "item_status" | "document_status";
  key: string;
  status: string;
  client_updated_at: string;
  deviceId: string;
};

function toApiTimelineStatus(
  status: string,
): "not_started" | "in_progress" | "done" {
  switch (status) {
    case "pending":
    case "not_started":
      return "not_started";
    case "in_progress":
      return "in_progress";
    case "completed":
    case "done":
      return "done";
    default:
      throw new Error(`Unsupported local timeline status: ${status}`);
  }
}

export async function flushOutbox(): Promise<boolean> {
  const changes = useOutboxStore.getState().changes;
  const deviceId = useSettingsStore.getState().deviceId;

  const body = {
    deviceId,
    changes: changes
      .filter((c) => c.type === "item_status")
      .map((c) => ({
        itemKey: c.payload.key,
        status: toApiTimelineStatus(c.payload.status),
        clientUpdatedAt: c.payload.client_updated_at,
        deviceId: c.deviceId,
      })),
    documents: changes
      .filter((c) => c.type === "document_status")
      .map((c) => {
        const [itemKey, documentKey] = c.payload.key.split(":");
        return {
          itemKey,
          documentKey,
          state: c.payload.status as "have" | "need",
          clientUpdatedAt: c.payload.client_updated_at,
          deviceId: c.deviceId,
        };
      }),
  };

  const res: SyncResponse = await syncTimeline(body);
  applyRemoteTimeline(res);
  useOutboxStore.getState().clearChanges();
  useSettingsStore
    .getState()
    .setLastSyncedAt(res.serverTime ?? new Date().toISOString());
  await flushDocumentUploadOutbox();
  return true;
}

/** Pull latest state from server without pushing any local changes. */
export async function pullRemote(): Promise<void> {
  const deviceId = useSettingsStore.getState().deviceId;
  const res: SyncResponse = await syncTimeline({
    deviceId,
    changes: [],
    documents: [],
  });
  applyRemoteTimeline(res);
  useSettingsStore
    .getState()
    .setLastSyncedAt(res.serverTime ?? new Date().toISOString());
}

/**
 * Merge server-returned timeline items into local store using last-write-wins
 * on clientUpdatedAt. A remote item wins only if its timestamp is strictly
 * newer than the locally stored one (or the item doesn't exist locally yet).
 */
function applyRemoteTimeline(res: SyncResponse) {
  if (!res.timeline?.length) return;

  const formatTitle = (raw: string) =>
    raw.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  const localItems = useTimelineStore.getState().items;
  // Build a map of local items keyed by itemKey for O(1) lookup
  const localMap = new Map(localItems.map((i) => [i.key, i]));

  // Pending outbox changes represent writes not yet confirmed by the server;
  // keep their timestamps so we can compare against incoming remote values.
  const pendingByKey = new Map(
    useOutboxStore
      .getState()
      .changes.filter((c) => c.type === "item_status")
      .map((c) => [c.payload.key, c.payload.client_updated_at]),
  );

  const merged = res.timeline.map((remote) => {
    const local = localMap.get(remote.itemKey);
    const pendingTs = pendingByKey.get(remote.itemKey);

    // If there's a pending local write that is newer than the remote, keep local status.
    const remoteWins =
      !pendingTs || new Date(remote.clientUpdatedAt) >= new Date(pendingTs);

    const status = remoteWins
      ? remote.status === "done"
        ? ("completed" as const)
        : remote.status === "in_progress"
          ? ("in_progress" as const)
          : ("pending" as const)
      : (local?.status ?? ("pending" as const));

    return {
      key: remote.itemKey,
      title: remote.title?.includes("_")
        ? formatTitle(remote.title)
        : remote.title,
      description: remote.summary,
      category: local?.category ?? "",
      priority:
        remote.priority >= 3
          ? ("high" as const)
          : remote.priority === 2
            ? ("medium" as const)
            : ("low" as const),
      status,
      dueDate: remote.dueDate,
      dayOffset: local?.dayOffset ?? 0,
      deadlineType: local?.deadlineType,
      prerequisites: local?.prerequisites,
      whyRelevant: local?.whyRelevant,
    };
  });

  useTimelineStore.getState().setItems(merged);
}

export async function flushChatOutbox(): Promise<void> {
  const { outbox, dequeue, addMessage, updateMessage } =
    useChatStore.getState();
  if (outbox.length === 0) return;

  for (const item of [...outbox]) {
    try {
      const res = await askChat({ message: item.text });
      const assistantId = `${item.id}-a`;
      addMessage({
        id: assistantId,
        role: "assistant",
        text: res.fallback ? "Sorry, I could not answer that." : res.answer,
        sources: res.sources,
        status: "sent",
        createdAt: new Date().toISOString(),
      });
      updateMessage(item.id, { status: "sent" });
      dequeue(item.id);
    } catch {
      updateMessage(item.id, { status: "error" });
    }
  }
}
