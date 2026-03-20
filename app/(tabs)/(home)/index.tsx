import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  Animated,
  RefreshControl,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import { Image } from "expo-image";
import { Camera, BookOpen, Plus } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS } from "@/constants/JournalColors";
import { FONTS } from "@/constants/JournalFonts";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { apiGet, apiDelete } from "@/utils/api";

interface JournalEntry {
  id: string;
  user_id: string;
  title: string;
  body: string;
  photo_url: string | null;
  entry_date: string;
  created_at: string;
  updated_at: string;
}

function formatEntryDate(dateStr: string): string {
  const date = new Date(dateStr + "T12:00:00");
  return date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

function SkeletonCard() {
  const opacity = useRef(new Animated.Value(0.3)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.7, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.3, duration: 800, useNativeDriver: true }),
      ])
    ).start();
  }, []);
  return (
    <Animated.View
      style={{
        opacity,
        backgroundColor: COLORS.surface,
        borderRadius: 16,
        marginHorizontal: 20,
        marginBottom: 12,
        overflow: "hidden",
        borderWidth: 1,
        borderColor: COLORS.border,
        boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
      }}
    >
      <View style={{ height: 120, backgroundColor: COLORS.surfaceSecondary }} />
      <View style={{ padding: 16, gap: 8 }}>
        <View style={{ height: 12, width: "40%", borderRadius: 6, backgroundColor: COLORS.surfaceSecondary }} />
        <View style={{ height: 18, width: "75%", borderRadius: 6, backgroundColor: COLORS.surfaceSecondary }} />
        <View style={{ height: 13, width: "90%", borderRadius: 6, backgroundColor: COLORS.surfaceSecondary }} />
        <View style={{ height: 13, width: "60%", borderRadius: 6, backgroundColor: COLORS.surfaceSecondary }} />
      </View>
    </Animated.View>
  );
}

function AnimatedListItem({ index, children }: { index: number; children: React.ReactNode }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(16)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 350, delay: index * 70, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 350, delay: index * 70, useNativeDriver: true }),
    ]).start();
  }, []);
  return (
    <Animated.View style={{ opacity, transform: [{ translateY }] }}>
      {children}
    </Animated.View>
  );
}

function EntryCard({
  entry,
  index,
  onPress,
  onEdit,
  onDelete,
}: {
  entry: JournalEntry;
  index: number;
  onPress: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const dateDisplay = formatEntryDate(entry.entry_date);
  const hasPhoto = !!entry.photo_url;

  return (
    <AnimatedListItem index={index}>
      <AnimatedPressable
        onPress={onPress}
        onLongPress={() => {
          console.log(`[Journal] Long press on entry: ${entry.id}`);
          Alert.alert(entry.title, "What would you like to do?", [
            { text: "Edit", onPress: onEdit },
            { text: "Delete", style: "destructive", onPress: onDelete },
            { text: "Cancel", style: "cancel" },
          ]);
        }}
        style={{
          backgroundColor: COLORS.surface,
          borderRadius: 16,
          marginHorizontal: 20,
          marginBottom: 12,
          overflow: "hidden",
          borderWidth: 1,
          borderColor: COLORS.border,
          boxShadow: "0 1px 4px rgba(0,0,0,0.04), 0 4px 12px rgba(201,116,143,0.06)",
        }}
      >
        {hasPhoto && (
          <Image
            source={{ uri: entry.photo_url! }}
            style={{ width: "100%", height: 160 }}
            contentFit="cover"
          />
        )}
        <View style={{ padding: 16, gap: 4 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text
              style={{
                fontFamily: FONTS.dmSansRegular,
                fontSize: 12,
                color: COLORS.textTertiary,
                letterSpacing: 0.3,
              }}
            >
              {dateDisplay}
            </Text>
            {hasPhoto && <Camera size={14} color={COLORS.textTertiary} />}
          </View>
          <Text
            numberOfLines={1}
            style={{
              fontFamily: FONTS.playfairBold,
              fontSize: 18,
              color: COLORS.text,
              marginTop: 2,
            }}
          >
            {entry.title}
          </Text>
          <Text
            numberOfLines={2}
            style={{
              fontFamily: FONTS.dmSansRegular,
              fontSize: 14,
              color: COLORS.textSecondary,
              lineHeight: 20,
            }}
          >
            {entry.body}
          </Text>
        </View>
      </AnimatedPressable>
    </AnimatedListItem>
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
        <BookOpen size={32} color={COLORS.primary} />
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
        Start your story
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
        Your journal entries will appear here. Tap + to write your first entry.
      </Text>
    </View>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchEntries = useCallback(async () => {
    console.log("[Journal] Fetching entries");
    try {
      const data = await apiGet<{ entries: JournalEntry[] } | JournalEntry[]>("/api/entries");
      const list = Array.isArray(data) ? data : (data as { entries: JournalEntry[] }).entries ?? [];
      console.log(`[Journal] Fetched ${list.length} entries`);
      const sorted = [...list].sort(
        (a, b) => new Date(b.entry_date).getTime() - new Date(a.entry_date).getTime()
      );
      setEntries(sorted);
    } catch (err) {
      console.error("[Journal] Failed to fetch entries:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      console.log("[Journal] Screen focused — refreshing entries");
      fetchEntries();
    }, [fetchEntries])
  );

  const handleRefresh = () => {
    console.log("[Journal] Pull to refresh");
    setRefreshing(true);
    fetchEntries();
  };

  const handleDelete = (entry: JournalEntry) => {
    console.log(`[Journal] Delete entry pressed: ${entry.id}`);
    Alert.alert("Delete entry?", "This can't be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete entry",
        style: "destructive",
        onPress: async () => {
          console.log(`[Journal] Confirming delete: ${entry.id}`);
          try {
            await apiDelete(`/api/entries/${entry.id}`);
            setEntries((prev) => prev.filter((e) => e.id !== entry.id));
          } catch (err) {
            console.error("[Journal] Delete failed:", err);
            Alert.alert("Couldn't delete entry", "Please try again.");
          }
        },
      },
    ]);
  };

  const handleNewEntry = () => {
    console.log("[Journal] New entry button pressed");
    router.push("/entry/new");
  };

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      {loading ? (
        <View style={{ paddingTop: insets.top + 120 }}>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </View>
      ) : (
        <FlatList
          data={entries}
          keyExtractor={(item) => item.id}
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={{
            paddingTop: 8,
            paddingBottom: insets.bottom + 100,
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={<EmptyState />}
          renderItem={({ item, index }) => (
            <EntryCard
              entry={item}
              index={index}
              onPress={() => {
                console.log(`[Journal] Entry tapped: ${item.id}`);
                router.push(`/entry/${item.id}`);
              }}
              onEdit={() => {
                console.log(`[Journal] Edit entry: ${item.id}`);
                router.push(`/entry/edit/${item.id}`);
              }}
              onDelete={() => handleDelete(item)}
            />
          )}
        />
      )}

      {/* FAB */}
      <AnimatedPressable
        onPress={handleNewEntry}
        style={{
          position: "absolute",
          bottom: insets.bottom + 90,
          right: 24,
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: COLORS.primary,
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 4px 16px rgba(201,116,143,0.4)",
        }}
      >
        <Plus size={26} color="#fff" strokeWidth={2.5} />
      </AnimatedPressable>
    </View>
  );
}
