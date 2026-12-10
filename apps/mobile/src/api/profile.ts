import { Platform } from "react-native";
import type { NotifPrefs } from "../store/settings.store";
import { apiFetch } from "./client";

export interface Profile {
  id: string;
  email: string;
  name?: string;
  language: string;
  destinationRegion: string;
  status: string;
  arrivalDate: string | null;
  permitType: string;
  jobStartDate?: string | null;
  originCountry?: string;
  educationLevel?: string;
}

export interface UpdateProfilePayload {
  name?: string;
  language?: string;
  destinationRegion: string;
  status: string;
  arrivalDate: string;
  permitType: string;
  jobStartDate?: string | null;
  originCountry?: string;
  educationLevel?: string;
}

export function getProfile() {
  return apiFetch<Profile>("/me/profile");
}

export function updateProfile(data: UpdateProfilePayload) {
  return apiFetch<Profile>("/me/profile", {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export function deleteAccount() {
  return apiFetch<void>("/me", { method: "DELETE" });
}

export function registerPushToken(token: string, deviceId: string) {
  return apiFetch<void>("/me/push-token", {
    method: "POST",
    body: JSON.stringify({ token, deviceId, platform: Platform.OS }),
  });
}

export function unregisterPushToken(deviceId: string) {
  return apiFetch<void>(
    `/me/push-token?deviceId=${encodeURIComponent(deviceId)}`,
    {
      method: "DELETE",
    },
  );
}

export function getNotificationPreferences() {
  return apiFetch<NotifPrefs>("/me/notification-preferences");
}

export function updateNotificationPreferences(preferences: NotifPrefs) {
  return apiFetch<NotifPrefs>("/me/notification-preferences", {
    method: "PUT",
    body: JSON.stringify(preferences),
  });
}
