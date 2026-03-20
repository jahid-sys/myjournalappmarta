import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  Animated,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { Image } from "expo-image";
import { Pencil, Trash2 } from "lucide-react-native";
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

function formatFullDate(dateStr: string): string {
  const date = new Date(dateStr + "T12:00:00");
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function EntryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [entry, setEntry] = useState<JournalEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const fetchEntry = async () => {
      console.log(`[Entry] Fetching entry: ${id}`);
      try {
        const data = await apiGet<JournalEntry>(`/api/entries/${id}`);
        setEntry(data);
        Animated.timing(fadeAnim, { toValue: 1, duration: 350, useNativeDriver: true }).start();
      } catch (err) {
        console.error("[Entry] Failed to fetch entry:", err);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchEntry();
  }, [id]);

  const handleDelete = () => {
    console.log(`[Entry] Delete pressed for: ${id}`);
    Alert.alert("Delete entry?", "This can't be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete entry",
        style: "destructive",
        onPress: async () => {
          console.log(`[Entry] Confirming delete: ${id}`);
          setDeleting(true);
          try {
            await apiDelete(`/api/entries/${id}`);
            router.back();
          } catch (err) {
            console.error("[Entry] Delete failed:", err);
            Alert.alert("Couldn't delete entry", "Please try again.");
            setDeleting(false);
          }
        },
      },
    ]);
  };

  const handleEdit = () => {
    console.log(`[Entry] Edit pressed for: ${id}`);
    router.push(`/entry/edit/${id}`);
  };

  const entryTitle = entry?.title || "Entry";
  const dateDisplay = entry ? formatFullDate(entry.entry_date) : "";
  const hasPhoto = !!entry?.photo_url;

  return (
    <>
      <Stack.Screen
        options={{
          title: entryTitle,
          headerTitleStyle: { fontFamily: FONTS.playfairBold, color: COLORS.text },
          headerStyle: { backgroundColor: COLORS.background },
          headerShadowVisible: false,
          headerRight: () => (
            <View style={{ flexDirection: "row", gap: 8 }}>
              <AnimatedPressable
                onPress={handleEdit}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: COLORS.primaryMuted,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Pencil size={18} color={COLORS.primary} />
              </AnimatedPressable>
              <AnimatedPressable
                onPress={handleDelete}
                disabled={deleting}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: "rgba(224,92,106,0.1)",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {deleting ? (
                  <ActivityIndicator size="small" color={COLORS.danger} />
                ) : (
                  <Trash2 size={18} color={COLORS.danger} />
                )}
              </AnimatedPressable>
            </View>
          ),
        }}
      />

      {loading ? (
        <View style={{ flex: 1, backgroundColor: COLORS.background, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={COLORS.primary} />
        </View>
      ) : !entry ? (
        <View style={{ flex: 1, backgroundColor: COLORS.background, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ fontFamily: FONTS.dmSansRegular, fontSize: 15, color: COLORS.textSecondary }}>
            Entry not found
          </Text>
        </View>
      ) : (
        <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
          <ScrollView
            contentInsetAdjustmentBehavior="automatic"
            style={{ flex: 1, backgroundColor: COLORS.background }}
            contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
            showsVerticalScrollIndicator={false}
          >
            {hasPhoto && (
              <Image
                source={{ uri: entry.photo_url! }}
                style={{ width: "100%", height: 280 }}
                contentFit="cover"
              />
            )}
            <View style={{ paddingHorizontal: 20, paddingTop: hasPhoto ? 20 : 8 }}>
              <Text
                style={{
                  fontFamily: FONTS.dmSansRegular,
                  fontSize: 13,
                  color: COLORS.textTertiary,
                  letterSpacing: 0.3,
                  marginBottom: 8,
                }}
              >
                {dateDisplay}
              </Text>
              <Text
                style={{
                  fontFamily: FONTS.playfairBold,
                  fontSize: 26,
                  color: COLORS.text,
                  lineHeight: 34,
                  marginBottom: 16,
                  letterSpacing: -0.3,
                }}
              >
                {entry.title}
              </Text>
              <View style={{ height: 1, backgroundColor: COLORS.border, marginBottom: 20 }} />
              <Text
                selectable
                style={{
                  fontFamily: FONTS.dmSansRegular,
                  fontSize: 16,
                  color: COLORS.text,
                  lineHeight: 26,
                }}
              >
                {entry.body}
              </Text>
            </View>
          </ScrollView>
        </Animated.View>
      )}
    </>
  );
}
