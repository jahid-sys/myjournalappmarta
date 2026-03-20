import { Stack } from "expo-router";
import { COLORS } from "@/constants/JournalColors";
import { FONTS } from "@/constants/JournalFonts";

export default function GalleryLayout() {
  return (
    <Stack
      screenOptions={{
        headerTransparent: true,
        headerShadowVisible: false,
        headerLargeTitleShadowVisible: false,
        headerLargeStyle: { backgroundColor: "transparent" },
        headerBlurEffect: "none",
        headerLargeTitle: true,
        headerBackButtonDisplayMode: "minimal",
        headerTitleStyle: {
          fontFamily: FONTS.playfairBold,
          color: COLORS.text,
        },
        headerLargeTitleStyle: {
          fontFamily: FONTS.playfairBold,
          color: COLORS.text,
        },
      }}
    >
      <Stack.Screen name="index" options={{ title: "Memories" }} />
    </Stack>
  );
}
