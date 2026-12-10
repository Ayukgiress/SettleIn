import { colors } from "@/theme/colors";
import { spacing } from "@/theme/spacing";
import { typography } from "@/theme/typography";
import { LinearGradient } from "expo-linear-gradient";
import * as Location from "expo-location";
import { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    Linking,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import MapView, { Callout, Marker, PROVIDER_DEFAULT } from "react-native-maps";
import {
    SafeAreaView,
    useSafeAreaInsets,
} from "react-native-safe-area-context";

interface Office {
  id: string;
  name: string;
  type: "service-bc" | "service-canada" | "icbc";
  address: string;
  lat: number;
  lng: number;
  phone?: string;
  url: string;
  hours?: string;
  holidays?: string;
  appointmentUrl?: string;
  transit?: string;
}

const OFFICES: Office[] = [
  {
    id: "sbc-van",
    name: "Service BC — Vancouver",
    type: "service-bc",
    address: "605 Robson St, Vancouver, BC",
    lat: 49.2827,
    lng: -123.1207,
    phone: "1-800-663-7867",
    url: "https://www2.gov.bc.ca/gov/content/governments/organizational-structure/ministries-organizations/ministries/citizens-services/servicebc",
    hours: "Check current posted hours before visiting",
    holidays: "Closed on statutory holidays",
    appointmentUrl:
      "https://www2.gov.bc.ca/gov/content/governments/organizational-structure/ministries-organizations/ministries/citizens-services/servicebc",
    transit:
      "Accessible by Metro Vancouver transit; use the Google Maps transit directions link.",
  },
  {
    id: "sbc-sur",
    name: "Service BC — Surrey",
    type: "service-bc",
    address: "10334 152A St, Surrey, BC",
    lat: 49.1913,
    lng: -122.849,
    phone: "1-800-663-7867",
    url: "https://www2.gov.bc.ca/gov/content/governments/organizational-structure/ministries-organizations/ministries/citizens-services/servicebc",
    hours: "Mon-Fri 8:30am-5pm",
    holidays: "Statutory holidays",
    appointmentUrl:
      "https://www2.gov.bc.ca/gov/content/governments/organizational-structure/ministries-organizations/ministries/citizens-services/servicebc/appointments",
  },
  {
    id: "sc-van",
    name: "Service Canada — Vancouver",
    type: "service-canada",
    address: "300 W Georgia St, Vancouver, BC",
    lat: 49.2837,
    lng: -123.1163,
    phone: "1-800-622-6232",
    url: "https://www.canada.ca/en/employment-social-development/corporate/portfolio/service-canada.html",
    hours: "Mon-Fri 8:30am-4:30pm",
    holidays: "Statutory holidays",
    appointmentUrl:
      "https://www.canada.ca/en/employment-social-development/corporate/portfolio/service-canada.html#appointments",
  },
  {
    id: "sc-bur",
    name: "Service Canada — Burnaby",
    type: "service-canada",
    address: "4940 Canada Way, Burnaby, BC",
    lat: 49.2488,
    lng: -122.9805,
    phone: "1-800-622-6232",
    url: "https://www.canada.ca/en/employment-social-development/corporate/portfolio/service-canada.html",
    hours: "Mon-Fri 8:30am-4:30pm",
    holidays: "Statutory holidays",
    appointmentUrl:
      "https://www.canada.ca/en/employment-social-development/corporate/portfolio/service-canada.html#appointments",
  },
  {
    id: "icbc-van",
    name: "ICBC Driver Licensing — Vancouver",
    type: "icbc",
    address: "1750 W 75th Ave, Vancouver, BC",
    lat: 49.2244,
    lng: -123.1551,
    phone: "1-800-950-1498",
    url: "https://www.icbc.com/driver-licensing/visit-dl-office",
    hours: "Mon-Fri 8:30am-4:30pm",
    holidays: "Statutory holidays",
    appointmentUrl:
      "https://www.icbc.com/driver-licensing/visit-dl-office#appointments",
  },
  {
    id: "icbc-sur",
    name: "ICBC Driver Licensing — Surrey",
    type: "icbc",
    address: "7025 King George Blvd, Surrey, BC",
    lat: 49.1503,
    lng: -122.8453,
    phone: "1-800-950-1498",
    url: "https://www.icbc.com/driver-licensing/visit-dl-office",
    hours: "Mon-Fri 8:30am-4:30pm",
    holidays: "Statutory holidays",
    appointmentUrl:
      "https://www.icbc.com/driver-licensing/visit-dl-office#appointments",
  },
  {
    id: "icbc-bur",
    name: "ICBC Driver Licensing — Burnaby",
    type: "icbc",
    address: "4299 Canada Way, Burnaby, BC",
    lat: 49.2468,
    lng: -122.9901,
    phone: "1-800-950-1498",
    url: "https://www.icbc.com/driver-licensing/visit-dl-office",
    hours: "Mon-Fri 8:30am-4:30pm",
    holidays: "Statutory holidays",
    appointmentUrl:
      "https://www.icbc.com/driver-licensing/visit-dl-office#appointments",
  },
];

const TYPE_LABEL: Record<Office["type"], string> = {
  "service-bc": "Service BC",
  "service-canada": "Service Canada",
  icbc: "ICBC",
};

const TYPE_COLOR: Record<Office["type"], string> = {
  "service-bc": "#2563EB",
  "service-canada": "#DC2626",
  icbc: "#059669",
};

const TYPE_PIN: Record<Office["type"], string> = {
  "service-bc": "🔵",
  "service-canada": "🔴",
  icbc: "🟢",
};

function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function OfficesScreen() {
  const insets = useSafeAreaInsets();
  const tabBarH = 68 + Math.max(insets.bottom, 6);
  const mapRef = useRef<MapView>(null);

  const [userLoc, setUserLoc] = useState<{ lat: number; lng: number } | null>(
    null,
  );
  const [locError, setLocError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Office["type"] | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [view, setView] = useState<"map" | "list">("map");

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setLocError("Location permission denied — showing all offices.");
        setLoading(false);
        return;
      }
      try {
        const loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        setUserLoc({ lat: loc.coords.latitude, lng: loc.coords.longitude });
      } catch {
        setLocError("Could not get location — showing all offices.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = OFFICES.filter((o) => filter === "all" || o.type === filter);

  const sorted = [...filtered].sort((a, b) => {
    if (!userLoc) return 0;
    return (
      distanceKm(userLoc.lat, userLoc.lng, a.lat, a.lng) -
      distanceKm(userLoc.lat, userLoc.lng, b.lat, b.lng)
    );
  });

  const selectedOffice = selectedId
    ? (OFFICES.find((o) => o.id === selectedId) ?? null)
    : null;

  const focusOffice = (office: Office) => {
    setSelectedId(office.id);
    if (view === "map") {
      mapRef.current?.animateToRegion(
        {
          latitude: office.lat,
          longitude: office.lng,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        },
        400,
      );
    }
  };

  const FILTERS: { id: Office["type"] | "all"; label: string }[] = [
    { id: "all", label: "All" },
    { id: "service-bc", label: "Service BC" },
    { id: "service-canada", label: "Service Canada" },
    { id: "icbc", label: "ICBC" },
  ];

  // Initial map region — centred on Vancouver area
  const initialRegion = userLoc
    ? {
        latitude: userLoc.lat,
        longitude: userLoc.lng,
        latitudeDelta: 0.25,
        longitudeDelta: 0.25,
      }
    : {
        latitude: 49.2827,
        longitude: -123.1207,
        latitudeDelta: 0.35,
        longitudeDelta: 0.35,
      };

  return (
    <View style={s.screen}>
      {/* Header */}
      <LinearGradient
        colors={[colors.navBg, "#243258"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={s.header}
      >
        <SafeAreaView edges={["top"]}>
          <View style={s.headerRow}>
            <View>
              <Text style={s.headerTitle}>Nearby Offices</Text>
              <Text style={s.headerSub}>
                Service BC · Service Canada · ICBC
              </Text>
            </View>
            {/* Map / List toggle */}
            <View style={s.viewToggle}>
              <TouchableOpacity
                style={[s.toggleBtn, view === "map" && s.toggleBtnActive]}
                onPress={() => setView("map")}
              >
                <Text
                  style={[
                    s.toggleBtnText,
                    view === "map" && s.toggleBtnTextActive,
                  ]}
                >
                  🗺 Map
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.toggleBtn, view === "list" && s.toggleBtnActive]}
                onPress={() => setView("list")}
              >
                <Text
                  style={[
                    s.toggleBtnText,
                    view === "list" && s.toggleBtnTextActive,
                  ]}
                >
                  ☰ List
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Type filters */}
          <View style={s.filterRow}>
            {FILTERS.map((f) => (
              <TouchableOpacity
                key={f.id}
                style={[s.filterChip, filter === f.id && s.filterChipActive]}
                onPress={() => setFilter(f.id)}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    s.filterChipText,
                    filter === f.id && s.filterChipTextActive,
                  ]}
                >
                  {f.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </SafeAreaView>
      </LinearGradient>

      {locError && (
        <View style={s.locBanner}>
          <Text style={s.locBannerText}>📍 {locError}</Text>
        </View>
      )}

      {loading ? (
        <View style={s.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={s.loadingText}>Getting your location…</Text>
        </View>
      ) : view === "map" ? (
        <View style={{ flex: 1 }}>
          <MapView
            ref={mapRef}
            style={s.map}
            provider={PROVIDER_DEFAULT}
            initialRegion={initialRegion}
            showsUserLocation
            showsMyLocationButton
          >
            {filtered.map((office) => (
              <Marker
                key={office.id}
                coordinate={{ latitude: office.lat, longitude: office.lng }}
                pinColor={TYPE_COLOR[office.type]}
                onPress={() => setSelectedId(office.id)}
              >
                <Callout tooltip onPress={() => focusOffice(office)}>
                  <View style={s.callout}>
                    <View
                      style={[
                        s.calloutTag,
                        { backgroundColor: TYPE_COLOR[office.type] + "20" },
                      ]}
                    >
                      <Text
                        style={[
                          s.calloutTagText,
                          { color: TYPE_COLOR[office.type] },
                        ]}
                      >
                        {TYPE_LABEL[office.type]}
                      </Text>
                    </View>
                    <Text style={s.calloutName}>{office.name}</Text>
                    <Text style={s.calloutAddress}>{office.address}</Text>
                    {userLoc && (
                      <Text style={s.calloutDist}>
                        {distanceKm(
                          userLoc.lat,
                          userLoc.lng,
                          office.lat,
                          office.lng,
                        ).toFixed(1)}{" "}
                        km away
                      </Text>
                    )}
                    <View style={s.calloutActions}>
                      {office.phone && (
                        <TouchableOpacity
                          style={s.calloutBtn}
                          onPress={() => Linking.openURL(`tel:${office.phone}`)}
                        >
                          <Text style={s.calloutBtnText}>📞 Call</Text>
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity
                        style={[s.calloutBtn, s.calloutBtnPrimary]}
                        onPress={() =>
                          Linking.openURL(
                            `https://maps.google.com/?q=${encodeURIComponent(office.address)}`,
                          )
                        }
                      >
                        <Text style={[s.calloutBtnText, { color: "#fff" }]}>
                          Directions
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </Callout>
              </Marker>
            ))}
          </MapView>

          {/* Bottom office list strip */}
          <View style={[s.strip, { paddingBottom: tabBarH }]}>
            <FlatList
              horizontal
              data={sorted}
              keyExtractor={(o) => o.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={s.stripContent}
              renderItem={({ item: office }) => {
                const dist = userLoc
                  ? distanceKm(userLoc.lat, userLoc.lng, office.lat, office.lng)
                  : null;
                const isSelected = selectedId === office.id;
                const color = TYPE_COLOR[office.type];
                return (
                  <TouchableOpacity
                    style={[s.stripCard, isSelected && s.stripCardSelected]}
                    onPress={() => focusOffice(office)}
                    activeOpacity={0.85}
                  >
                    <Text style={s.stripPin}>{TYPE_PIN[office.type]}</Text>
                    <Text style={s.stripName} numberOfLines={1}>
                      {office.name}
                    </Text>
                    {dist !== null && (
                      <Text style={[s.stripDist, { color }]}>
                        {dist.toFixed(1)} km
                      </Text>
                    )}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </View>
      ) : (
        /* List view */
        <FlatList
          data={sorted}
          keyExtractor={(o) => o.id}
          contentContainerStyle={[
            s.list,
            { paddingBottom: tabBarH + spacing.md },
          ]}
          renderItem={({ item: office }) => {
            const dist = userLoc
              ? distanceKm(userLoc.lat, userLoc.lng, office.lat, office.lng)
              : null;
            const color = TYPE_COLOR[office.type];
            return (
              <View style={s.card}>
                <View
                  style={[
                    s.typeTag,
                    {
                      backgroundColor: color + "18",
                      borderColor: color + "40",
                    },
                  ]}
                >
                  <Text style={[s.typeTagText, { color }]}>
                    {TYPE_LABEL[office.type]}
                  </Text>
                </View>
                <Text style={s.officeName}>{office.name}</Text>
                <Text style={s.officeAddress}>{office.address}</Text>
                {office.hours && (
                  <Text style={s.officeAddress}>Hours: {office.hours}</Text>
                )}
                {office.transit && (
                  <Text style={s.officeAddress}>Transit: {office.transit}</Text>
                )}
                {dist !== null && (
                  <Text style={s.dist}>{dist.toFixed(1)} km away</Text>
                )}
                <View style={s.actions}>
                  {office.phone && (
                    <TouchableOpacity
                      style={s.actionBtn}
                      onPress={() => Linking.openURL(`tel:${office.phone}`)}
                      activeOpacity={0.8}
                    >
                      <Text style={s.actionBtnText}>📞 Call</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={[s.actionBtn, s.actionBtnPrimary]}
                    onPress={() =>
                      Linking.openURL(
                        `https://maps.google.com/?q=${encodeURIComponent(office.address)}`,
                      )
                    }
                    activeOpacity={0.8}
                  >
                    <Text style={[s.actionBtnText, { color: "#fff" }]}>
                      🗺 Directions
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },

  header: { paddingBottom: spacing.sm, paddingHorizontal: spacing.md },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingTop: spacing.xs,
  },
  headerTitle: { ...typography.h2, color: "#fff", marginTop: spacing.xs },
  headerSub: {
    ...typography.caption,
    color: "rgba(255,255,255,0.55)",
    marginTop: 2,
    marginBottom: spacing.sm,
  },

  viewToggle: { flexDirection: "row", gap: 6, marginTop: spacing.xs },
  toggleBtn: {
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  toggleBtnActive: { backgroundColor: "#fff" },
  toggleBtnText: {
    fontSize: 12,
    fontWeight: "600",
    color: "rgba(255,255,255,0.75)",
  },
  toggleBtnTextActive: { color: colors.primary },

  filterRow: {
    flexDirection: "row",
    gap: spacing.xs,
    paddingBottom: spacing.sm,
    flexWrap: "wrap",
  },
  filterChip: {
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 5,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  filterChipActive: { backgroundColor: "#fff" },
  filterChipText: {
    ...typography.caption,
    color: "rgba(255,255,255,0.75)",
    fontWeight: "600",
  },
  filterChipTextActive: { color: colors.primary },

  locBanner: {
    backgroundColor: colors.warningLight,
    borderBottomWidth: 1,
    borderBottomColor: colors.warning,
    padding: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  locBannerText: {
    ...typography.caption,
    color: colors.warning,
    fontWeight: "600",
  },

  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  loadingText: { ...typography.body, color: colors.textMuted },

  // Map
  map: { flex: 1 },

  // Callout bubble
  callout: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 12,
    width: 220,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  calloutTag: {
    alignSelf: "flex-start",
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
    marginBottom: 4,
  },
  calloutTagText: { fontSize: 10, fontWeight: "700" },
  calloutName: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 2,
  },
  calloutAddress: {
    fontSize: 11,
    color: "#475569",
    lineHeight: 16,
    marginBottom: 4,
  },
  calloutDist: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.primary,
    marginBottom: 8,
  },
  calloutActions: { flexDirection: "row", gap: 6 },
  calloutBtn: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: 7,
    alignItems: "center",
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  calloutBtnPrimary: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  calloutBtnText: { fontSize: 11, fontWeight: "600", color: "#0F172A" },

  // Bottom strip
  strip: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(255,255,255,0.97)",
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    paddingTop: spacing.sm,
  },
  stripContent: { paddingHorizontal: spacing.md, gap: spacing.sm },
  stripCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 10,
    width: 140,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  stripCardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryFaint,
  },
  stripPin: { fontSize: 16, marginBottom: 4 },
  stripName: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0F172A",
    lineHeight: 15,
  },
  stripDist: { fontSize: 10, fontWeight: "600", marginTop: 3 },

  // List view
  list: { padding: spacing.md, gap: spacing.sm },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  typeTag: {
    alignSelf: "flex-start",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    marginBottom: spacing.xs,
  },
  typeTagText: { fontSize: 11, fontWeight: "700" },
  officeName: {
    ...typography.label,
    color: colors.text,
    fontSize: 15,
    marginBottom: 2,
  },
  officeAddress: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  dist: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: "600",
    marginTop: 4,
  },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
  actionBtn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: "center",
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  actionBtnPrimary: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  actionBtnText: {
    ...typography.caption,
    color: colors.text,
    fontWeight: "600",
  },
});
