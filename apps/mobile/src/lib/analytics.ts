import { apiFetch } from '../api/client';

type AnalyticsEvent =
  | 'onboarding_completed'
  | 'item_completed'
  | 'chat_question_asked'
  | 'chat_refused';

/**
 * Fire-and-forget analytics event. Never includes message content or PII.
 * Silently swallows errors so analytics never affects the user experience.
 */
export function trackEvent(event: AnalyticsEvent): void {
  void apiFetch<{ ok?: boolean }>('/analytics/events', {
    method: 'POST',
    body: JSON.stringify({ event, ts: new Date().toISOString() }),
  }).catch(() => {
    // Intentionally silent — analytics must never break the app.
  });
}
