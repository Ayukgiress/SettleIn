import { View, Text, StyleSheet, FlatList, TouchableOpacity, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTimelineStore } from '@/store/timeline.store';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

interface DocEntry {
  compositeKey: string;
  itemKey: string;
  docKey: string;
  uri: string;
}

export default function DocumentsScreen() {
  const insets = useSafeAreaInsets();
  const tabBarH = 68 + Math.max(insets.bottom, 6);
  const documentAttachments = useTimelineStore((s) => s.documentAttachments);
  const items = useTimelineStore((s) => s.items);

  const docs: DocEntry[] = Object.entries(documentAttachments).map(([key, uri]) => {
    const [itemKey, ...rest] = key.split(':');
    return { compositeKey: key, itemKey, docKey: rest.join(':'), uri };
  });

  // Group by item
  const grouped = docs.reduce<Record<string, DocEntry[]>>((acc, d) => {
    (acc[d.itemKey] ??= []).push(d);
    return acc;
  }, {});

  const sections = Object.entries(grouped).map(([itemKey, entries]) => ({
    itemKey,
    title: items.find((i) => i.key === itemKey)?.title ?? itemKey,
    entries,
  }));

  return (
    <View style={s.screen}>
      <LinearGradient
        colors={[colors.navBg, '#243258']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={s.header}
      >
        <SafeAreaView edges={['top']}>
          <Text style={s.headerTitle}>My Documents</Text>
          <Text style={s.headerSub}>{docs.length} attachment{docs.length !== 1 ? 's' : ''} across {sections.length} item{sections.length !== 1 ? 's' : ''}</Text>
        </SafeAreaView>
      </LinearGradient>

      {docs.length === 0 ? (
        <View style={s.empty}>
          <Text style={s.emptyIcon}>📂</Text>
          <Text style={s.emptyTitle}>No documents yet</Text>
          <Text style={s.emptySub}>Attach photos to checklist items and they'll appear here.</Text>
        </View>
      ) : (
        <FlatList
          data={sections}
          keyExtractor={(item) => item.itemKey}
          contentContainerStyle={[s.list, { paddingBottom: tabBarH + spacing.md }]}
          renderItem={({ item: section }) => (
            <View style={s.section}>
              <Text style={s.sectionTitle}>{section.title}</Text>
              <View style={s.grid}>
                {section.entries.map((doc) => (
                  <TouchableOpacity
                    key={doc.compositeKey}
                    style={s.thumb}
                    onPress={() => Linking.openURL(doc.uri).catch(() => {})}
                    activeOpacity={0.8}
                  >
                    <Image source={{ uri: doc.uri }} style={s.thumbImg} contentFit="cover" />
                    <Text style={s.thumbLabel} numberOfLines={1}>{doc.docKey}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

const THUMB = 100;

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { paddingBottom: spacing.md, paddingHorizontal: spacing.md },
  headerTitle: { ...typography.h2, color: '#fff', marginTop: spacing.xs },
  headerSub: { ...typography.caption, color: 'rgba(255,255,255,0.55)', marginTop: 2 },

  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  emptyIcon: { fontSize: 48, marginBottom: spacing.md },
  emptyTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.xs },
  emptySub: { ...typography.body, color: colors.textMuted, textAlign: 'center', lineHeight: 22 },

  list: { padding: spacing.md },
  section: { marginBottom: spacing.lg },
  sectionTitle: {
    ...typography.label,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    fontSize: 11,
    letterSpacing: 0.7,
    marginBottom: spacing.sm,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  thumb: {
    width: THUMB,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  thumbImg: { width: THUMB, height: THUMB },
  thumbLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    padding: 4,
    fontSize: 10,
  },
});
