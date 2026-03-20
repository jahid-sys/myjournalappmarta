import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  Animated,
  RefreshControl,
  useWindowDimensions,
} from "react-native";
import { useRouter } from "expo-router";
import { Image } from "expo-image";
import { Camera } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS } from "@/constants/JournalColors";
import { FONTS } from "@/constants/JournalFonts";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { apiGet } from "@/utils/api";

interface JournalEntry {
  id: string;
  title: string;
  photo_url: string | null;
  entry_date: string;
}

function formatShortDate(dateStr: string): string {
  const date = new Date(dateStr + "T12:00:00");
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function SkeletonGrid({ width }: { width: number }) {
  const opacity = useRef(new Animated.Value(0.3)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.7, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.3, duration: 800, useNativeDriver: true }),
      ])
    ).start();
  }, []);
  const itemSize = (width - 40 - 8) / 2;
  return (
    <Animated.View style={{ opacity, flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 20 }}>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <View
          key={i}
          style={{
            width: itemSize,
            height: itemSize,
            borderRadius: 16,
            backgroundColor: COLORS.surfaceSecondary,
          }}
        />
      ))}
    </Animated.View>
  );
}

function AnimatedGridItem({ index, children }: { index: number; children: React.ReactNode }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.92)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 350, delay: index * 60, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 350, delay: index * 60, useNativeDriver: true }),
    ]).start();
  }, []);
  return (
    <Animated.View style={{ opacity, transform: [{ scale }] }}>
      {children}
    </Animated.View>
  );
}

function EmptyState() {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40, paddingTop: 80 }}>
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: 20,
          backgroundColor: COLORS.primaryMuted,
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 20,
        }}
      >
        <Camera size={32} color={COLORS.primary} />
      </View>
      <Text
        style={{
          fontFamily: FONTS.playfairBold,
          fontSize: 22,
          color: COLORS.text,
          textAlign: "center",
          marginBottom: 10,
        }}
      >
        No photos yet
      </Text>
      <Text
        style={{
          fontFamily: FONTS.dmSansRegular,
          fontSize: 15,
          color: COLORS.textSecondary,
          textAlign: "center",
          lineHeight: 22,
        }}
      >
        Add a photo to your next journal entry to see it here.
      </Text>
    </View>
  );
}

export default function GalleryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const itemSize = (width - 40 - 8) / 2;

  const fetchEntries = useCallback(async () => {
    console.log("[Gallery] Fetching photo entries");
    try {
      const data = await apiGet<{ entries: JournalEntry[] } | JournalEntry[]>("/api/entries");
      const list = Array.isArray(data) ? data : (data as { entries: JournalEntry[] }).entries ?? [];
      console.log(`[Gallery] Fetched ${list.length} entries`);
      const withPhotos = list.filter((e) => !!e.photo_url);
      const sorted = withPhotos.sort(
        (a, b) => new Date(b.entry_date).getTime() - new Date(a.entry_date).getTime()
      );
      setEntries(sorted);
    } catch (err) {
      console.error("[Gallery] Failed to fetch entries:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  const handleRefresh = () => {
    console.log("[Gallery] Pull to refresh");
    setRefreshing(true);
    fetchEntries();
  };

  const renderItem = ({ item, index }: { item: JournalEntry; index: number }) => {
    const dateLabel = formatShortDate(item.entry_date);
    return (
      <AnimatedGridItem index={index}>
        <AnimatedPressable
          onPress={() => {
            console.log(`[Gallery] Photo tapped: ${item.id}`);
            router.push(`/entry/${item.id}`);
          }}
          style={{
            width: itemSize,
            height: itemSize,
            borderRadius: 16,
            overflow: "hidden",
          }}
        >
          <Image
            source={{ uri: item.photo_url! }}
            style={{ width: itemSize, height: itemSize }}
            contentFit="cover"
          />
          {/* Dark gradient overlay */}
          <View
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              height: 56,
              backgroundColor: "rgba(0,0,0,0.42)",
              justifyContent: "flex-end",
              paddingHorizontal: 10,
              paddingBottom: 8,
            }}
          />
          <Text
            style={{
              fontFamily: FONTS.dmSansMedium,
              fontSize: 12,
              color: "#fff",
              position: "absolute",
              bottom: 8,
              left: 10,
              textShadowColor: "rgba(0,0,0,0.5)",
              textShadowOffset: { width: 0, height: 1 },
              textShadowRadius: 2,
            }}
          >
            {dateLabel}
          </Text>
        </AnimatedPressable>
      </AnimatedGridItem>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      {loading ? (
        <View style={{ paddingTop: insets.top + 120 }}>
          <SkeletonGrid width={width} />
        </View>
      ) : (
        <FlatList
          data={entries}
          keyExtractor={(item) => item.id}
          numColumns={2}
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 8,
            paddingBottom: insets.bottom + 100,
            gap: 8,
          }}
          columnWrapperStyle={{ gap: 8 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={<EmptyState />}
          renderItem={renderItem}
        />
      )}
    </View>
  );
}
