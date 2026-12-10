import * as ImagePicker from 'expo-image-picker';
import { secureStorage, TOKEN_KEY } from './storage';
import { useTimelineStore } from '../store/timeline.store';

const BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/$/, '');

export interface PickedDocument {
  uri: string;
  mimeType: string;
  fileName: string;
}

export async function pickDocument(): Promise<PickedDocument | null> {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== 'granted') return null;

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.8,
    allowsEditing: false,
  });

  if (result.canceled || !result.assets[0]) return null;

  const asset = result.assets[0];
  return {
    uri: asset.uri,
    mimeType: asset.mimeType ?? 'image/jpeg',
    fileName: asset.fileName ?? `doc_${Date.now()}.jpg`,
  };
}

export async function takeDocumentPhoto(): Promise<PickedDocument | null> {
  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  if (status !== 'granted') return null;

  const result = await ImagePicker.launchCameraAsync({
    quality: 0.8,
    allowsEditing: false,
  });

  if (result.canceled || !result.assets[0]) return null;

  const asset = result.assets[0];
  return {
    uri: asset.uri,
    mimeType: asset.mimeType ?? 'image/jpeg',
    fileName: asset.fileName ?? `doc_${Date.now()}.jpg`,
  };
}

export async function uploadDocument(
  itemKey: string,
  docKey: string,
  file: PickedDocument,
): Promise<{ fileUrl: string }> {
  const token = await secureStorage.getItem(TOKEN_KEY);

  const form = new FormData();
  form.append('file', {
    uri: file.uri,
    type: file.mimeType,
    name: file.fileName,
  } as unknown as Blob);

  const res = await fetch(
    `${BASE_URL}/me/timeline/documents/${itemKey}/${docKey}/upload`,
    {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        // Do NOT set Content-Type — fetch sets it with the boundary automatically
      },
      body: form,
    },
  );

  if (!res.ok) throw new Error(`Upload failed: ${res.status}`);
  return res.json() as Promise<{ fileUrl: string }>;
}

/** Drain the document upload outbox — call when coming back online. */
export async function flushDocumentUploadOutbox(): Promise<void> {
  const store = useTimelineStore.getState();
  const { documentUploadOutbox, dequeueDocumentUpload, setDocumentAttachment } = store;
  if (documentUploadOutbox.length === 0) return;

  for (const item of [...documentUploadOutbox]) {
    try {
      const { fileUrl } = await uploadDocument(item.itemKey, item.docKey, {
        uri: item.localUri,
        mimeType: item.mimeType,
        fileName: item.fileName,
      });
      setDocumentAttachment(item.itemKey, item.docKey, fileUrl);
      dequeueDocumentUpload(item.id);
    } catch {
      // leave in outbox for next flush
    }
  }
}
