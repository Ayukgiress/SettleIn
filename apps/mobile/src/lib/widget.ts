import { Platform } from 'react-native';
import { getLocales } from 'expo-localization';
import { useTimelineStore } from '../store/timeline.store';
import { buildWidgetTimelineProps } from '../components/widgets/widget-data';

type WidgetRuntime = { updateTimelineWidgets: (props: ReturnType<typeof buildWidgetTimelineProps>) => void };
let runtimePromise: Promise<WidgetRuntime> | null = null;

function getWidgetRuntime() {
  runtimePromise ??= Platform.OS === 'ios'
    ? import('../components/widgets/widget-runtime.ios')
    : import('../components/widgets/widget-runtime.android');
  return runtimePromise;
}

/**
 * Mirrors the AsyncStorage-hydrated timeline into the native widget snapshots.
 * Call once from the app root and invoke the returned function on teardown.
 */
export function startWidgetBridge(): () => void {
  if (Platform.OS === 'web') return () => {};

  let stopped = false;
  let revision = 0;

  const refresh = () => {
    const state = useTimelineStore.getState();
    if (stopped || !state._hasHydrated) return;

    const currentRevision = ++revision;
    const locale = getLocales()[0]?.languageTag ?? 'en-CA';
    const props = buildWidgetTimelineProps(state.items, new Date(), locale);

    void getWidgetRuntime()
      .then((runtime) => {
        if (!stopped && currentRevision === revision) {
          runtime.updateTimelineWidgets(props);
        }
      })
      .catch(() => {
        // Native widget modules are unavailable in Expo Go and on web.
      });
  };

  const unsubscribe = useTimelineStore.subscribe((state, previousState) => {
    if (state.items !== previousState.items) refresh();
  });
  const unsubscribeHydration = useTimelineStore.persist.onFinishHydration(refresh);
  refresh();

  return () => {
    stopped = true;
    unsubscribe();
    unsubscribeHydration();
  };
}
