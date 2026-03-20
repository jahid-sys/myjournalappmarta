import React, { useEffect, useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  Alert,
  Animated,
} from "react-native";
import { ChevronRight, LogOut, Info, Shield } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS } from "@/constants/JournalColors";
import { FONTS } from "@/constants/JournalFonts";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { useAuth } from "@/contexts/AuthContext";
import { apiGet } from "@/utils/api";

interface Stats {
  total_entries: number;
  entries_with_photos: number;
}

function StatCard({ label, value }: { label: string; value: number | null }) {
  const displayValue = value !== null ? String(value) : "—";
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: COLORS.surface,
        borderRadius: 16,
        padding: 20,
        alignItems: "center",
        borderWidth: 1,
        borderColor: COLORS.border,
        boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
      }}
    >
      <Text
        style={{
          fontFamily: FONTS.playfairBold,
          fontSize: 32,
          color: COLORS.primary,
          marginBottom: 4,
        }}
      >
        {displayValue}
      </Text>
      <Text
        style={{
          fontFamily: FONTS.dmSansRegular,
          fontSize: 13,
          color: COLORS.textSecondary,
          textAlign: "center",
        }}
      >
        {label}
      </Text>
    </View>
  );
}

function SettingsRow({
  icon,
  label,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  onPress?: () => void;
}) {
  return (
    <AnimatedPressable
      onPress={() => {
        console.log(`[Profile] Settings row pressed: ${label}`);
        onPress?.();
      }}
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 14,
        paddingHorizontal: 16,
        gap: 12,
      }}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          backgroundColor: COLORS.primaryMuted,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {icon}
      </View>
      <Text
        style={{
          flex: 1,
          fontFamily: FONTS.dmSansRegular,
          fontSize: 15,
          color: COLORS.text,
        }}
      >
        {label}
      </Text>
      <ChevronRight size={18} color={COLORS.textTertiary} />
    </AnimatedPressable>
  );
}

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const insets = useSafeAreaInsets();
  const [stats, setStats] = useState<Stats | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const fetchStats = useCallback(async () => {
    console.log("[Profile] Fetching stats");
    try {
      const data = await apiGet<Stats>("/api/entries/stats");
      setStats(data);
    } catch (err) {
      console.error("[Profile] Failed to fetch stats:", err);
    }
  }, []);

  useEffect(() => {
    fetchStats();
    Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();
  }, []);

  const handleSignOut = () => {
    console.log("[Profile] Sign out pressed");
    Alert.alert("Sign out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign out",
        style: "destructive",
        onPress: async () => {
          console.log("[Profile] Confirming sign out");
          await signOut();
        },
      },
    ]);
  };

  const userName = user?.name || "Marta";
  const userEmail = user?.email || "";
  const initial = userName.charAt(0).toUpperCase();
  const totalEntries = stats?.total_entries ?? null;
  const withPhotos = stats?.entries_with_photos ?? null;

  return (
    <Animated.View style={{ flex: 1, opacity: fadeAnim, backgroundColor: COLORS.background }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          paddingBottom: insets.bottom + 100,
          paddingTop: 8,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Avatar + Name */}
        <View style={{ alignItems: "center", paddingTop: 32, paddingBottom: 32, paddingHorizontal: 20 }}>
          <View
            style={{
              width: 88,
              height: 88,
              borderRadius: 44,
              backgroundColor: COLORS.primary,
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 16,
              boxShadow: "0 4px 16px rgba(201,116,143,0.3)",
            }}
          >
            <Text
              style={{
                fontFamily: FONTS.playfairBold,
                fontSize: 36,
                color: "#fff",
              }}
            >
              {initial}
            </Text>
          </View>
          <Text
            style={{
              fontFamily: FONTS.playfairBold,
              fontSize: 24,
              color: COLORS.text,
              marginBottom: 4,
            }}
          >
            {userName}
          </Text>
          <Text
            style={{
              fontFamily: FONTS.dmSansRegular,
              fontSize: 14,
              color: COLORS.textSecondary,
            }}
          >
            {userEmail}
          </Text>
        </View>

        {/* Stats */}
        <View style={{ flexDirection: "row", gap: 12, paddingHorizontal: 20, marginBottom: 28 }}>
          <StatCard label="Total Entries" value={totalEntries} />
          <StatCard label="With Photos" value={withPhotos} />
        </View>

        {/* Settings */}
        <View style={{ paddingHorizontal: 20, marginBottom: 20 }}>
          <Text
            style={{
              fontFamily: FONTS.dmSansMedium,
              fontSize: 12,
              color: COLORS.textTertiary,
              letterSpacing: 0.8,
              textTransform: "uppercase",
              marginBottom: 8,
              paddingHorizontal: 4,
            }}
          >
            About
          </Text>
          <View
            style={{
              backgroundColor: COLORS.surface,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: COLORS.border,
              overflow: "hidden",
            }}
          >
            <SettingsRow
              icon={<Info size={18} color={COLORS.primary} />}
              label="About Marta's Journal"
            />
            <View style={{ height: 1, backgroundColor: COLORS.divider, marginHorizontal: 16 }} />
            <SettingsRow
              icon={<Shield size={18} color={COLORS.primary} />}
              label="Privacy Policy"
            />
          </View>
        </View>

        {/* Sign Out */}
        <View style={{ paddingHorizontal: 20 }}>
          <AnimatedPressable
            onPress={handleSignOut}
            style={{
              backgroundColor: COLORS.surface,
              borderRadius: 14,
              height: 52,
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "row",
              gap: 8,
              borderWidth: 1.5,
              borderColor: "rgba(224, 92, 106, 0.25)",
            }}
          >
            <LogOut size={18} color={COLORS.danger} />
            <Text
              style={{
                fontFamily: FONTS.dmSansMedium,
                fontSize: 15,
                color: COLORS.danger,
              }}
            >
              Sign out
            </Text>
          </AnimatedPressable>
        </View>
      </ScrollView>
    </Animated.View>
  );
}
