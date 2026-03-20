import React from "react";
import { View, Text } from "react-native";
import { Slot, useRouter, usePathname } from "expo-router";
import { BookOpen, Image, User } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS } from "@/constants/JournalColors";
import { FONTS } from "@/constants/JournalFonts";
import { AnimatedPressable } from "@/components/AnimatedPressable";

const TABS = [
  { name: "(home)", route: "/(tabs)/(home)" as const, label: "Journal", Icon: BookOpen },
  { name: "(gallery)", route: "/(tabs)/(gallery)" as const, label: "Memories", Icon: Image },
  { name: "(profile)", route: "/(tabs)/(profile)" as const, label: "Profile", Icon: User },
];

function JournalTabBar() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  const activeIndex = React.useMemo(() => {
    if (pathname.includes("gallery")) return 1;
    if (pathname.includes("profile")) return 2;
    return 0;
  }, [pathname]);

  return (
    <View
      style={{
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 1000,
        alignItems: "center",
        paddingBottom: insets.bottom + 12,
        pointerEvents: "box-none",
      }}
    >
      <View
        style={{
          flexDirection: "row",
          backgroundColor: "rgba(255,255,255,0.95)",
          borderRadius: 32,
          paddingHorizontal: 6,
          paddingVertical: 6,
          borderWidth: 1,
          borderColor: COLORS.border,
          boxShadow: "0 4px 20px rgba(201,116,143,0.15), 0 1px 4px rgba(0,0,0,0.06)",
        }}
      >
        {TABS.map((tab, index) => {
          const isActive = activeIndex === index;
          const { Icon } = tab;
          return (
            <AnimatedPressable
              key={tab.name}
              onPress={() => {
                console.log(`[Nav] Tab pressed: ${tab.label}`);
                router.push(tab.route);
              }}
              style={{
                alignItems: "center",
                justifyContent: "center",
                paddingHorizontal: 20,
                paddingVertical: 10,
                borderRadius: 26,
                backgroundColor: isActive ? COLORS.primaryMuted : "transparent",
                minWidth: 80,
                gap: 3,
              }}
            >
              <Icon
                size={22}
                color={isActive ? COLORS.primary : COLORS.textTertiary}
                strokeWidth={isActive ? 2.5 : 2}
              />
              <Text
                style={{
                  fontFamily: FONTS.dmSansMedium,
                  fontSize: 10,
                  color: isActive ? COLORS.primary : COLORS.textTertiary,
                  letterSpacing: 0.2,
                }}
              >
                {tab.label}
              </Text>
            </AnimatedPressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabLayout() {
  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background }}>
      <Slot />
      <JournalTabBar />
    </View>
  );
}
