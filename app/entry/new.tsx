import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Camera, X, Calendar } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS } from "@/constants/JournalColors";
import { FONTS } from "@/constants/JournalFonts";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { apiPost } from "@/utils/api";

function formatDisplayDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function NewEntryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [entryDate, setEntryDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [titleError, setTitleError] = useState("");
  const [bodyError, setBodyError] = useState("");

  const handlePickPhoto = async () => {
    console.log("[NewEntry] Add photo pressed");
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Permission needed",
        "Please allow access to your photo library in Settings to add photos."
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      console.log("[NewEntry] Photo selected:", result.assets[0].uri);
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleRemovePhoto = () => {
    console.log("[NewEntry] Remove photo pressed");
    setPhotoUri(null);
  };

  const handleSave = async () => {
    console.log("[NewEntry] Save entry pressed", { title, date: toISODate(entryDate) });
    let valid = true;
    if (!title.trim()) {
      setTitleError("Title is required");
      valid = false;
    } else {
      setTitleError("");
    }
    if (!body.trim()) {
      setBodyError("Entry body is required");
      valid = false;
    } else {
      setBodyError("");
    }
    if (!valid) return;

    setSaving(true);
    try {
      const payload: Record<string, string | null> = {
        title: title.trim(),
        body: body.trim(),
        entry_date: toISODate(entryDate),
        photo_url: photoUri,
      };
      console.log("[NewEntry] POST /api/entries", payload);
      await apiPost("/api/entries", payload);
      console.log("[NewEntry] Entry saved successfully");
      router.dismiss();
    } catch (err: any) {
      console.error("[NewEntry] Save failed:", err);
      Alert.alert("Couldn't save entry", err?.message || "Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    console.log("[NewEntry] Cancel pressed");
    router.dismiss();
  };

  const displayDate = formatDisplayDate(entryDate);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 20,
          paddingTop: insets.top + 16,
          paddingBottom: 12,
          borderBottomWidth: 1,
          borderBottomColor: COLORS.border,
        }}
      >
        <AnimatedPressable onPress={handleCancel}>
          <Text style={{ fontFamily: FONTS.dmSansRegular, fontSize: 16, color: COLORS.textSecondary }}>
            Cancel
          </Text>
        </AnimatedPressable>
        <Text style={{ fontFamily: FONTS.playfairBold, fontSize: 18, color: COLORS.text }}>
          New Entry
        </Text>
        <AnimatedPressable
          onPress={handleSave}
          disabled={saving}
          style={{
            backgroundColor: COLORS.primary,
            borderRadius: 20,
            paddingHorizontal: 16,
            paddingVertical: 8,
          }}
        >
          {saving ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={{ fontFamily: FONTS.dmSansMedium, fontSize: 15, color: "#fff" }}>
              Save entry
            </Text>
          )}
        </AnimatedPressable>
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 20,
          paddingBottom: insets.bottom + 40,
          gap: 16,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Date picker trigger */}
        <AnimatedPressable
          onPress={() => {
            console.log("[NewEntry] Date picker opened");
            setShowDatePicker(true);
          }}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            backgroundColor: COLORS.surfaceSecondary,
            borderRadius: 12,
            paddingHorizontal: 14,
            paddingVertical: 12,
            borderWidth: 1,
            borderColor: COLORS.border,
          }}
        >
          <Calendar size={18} color={COLORS.primary} />
          <Text style={{ fontFamily: FONTS.dmSansRegular, fontSize: 15, color: COLORS.text, flex: 1 }}>
            {displayDate}
          </Text>
        </AnimatedPressable>

        {showDatePicker && (
          <DateTimePicker
            value={entryDate}
            mode="date"
            display={Platform.OS === "ios" ? "inline" : "default"}
            onChange={(event, date) => {
              if (Platform.OS === "android") setShowDatePicker(false);
              if (date) {
                console.log("[NewEntry] Date changed:", date);
                setEntryDate(date);
              }
            }}
            maximumDate={new Date()}
            style={{ backgroundColor: COLORS.surface }}
          />
        )}
        {showDatePicker && Platform.OS === "ios" && (
          <AnimatedPressable
            onPress={() => setShowDatePicker(false)}
            style={{
              alignSelf: "flex-end",
              paddingHorizontal: 16,
              paddingVertical: 8,
              backgroundColor: COLORS.primary,
              borderRadius: 10,
            }}
          >
            <Text style={{ fontFamily: FONTS.dmSansMedium, fontSize: 14, color: "#fff" }}>Done</Text>
          </AnimatedPressable>
        )}

        {/* Title */}
        <View>
          <Text style={{ fontFamily: FONTS.dmSansMedium, fontSize: 13, color: COLORS.textSecondary, marginBottom: 6 }}>
            Title
          </Text>
          <TextInput
            value={title}
            onChangeText={(t) => { setTitle(t); if (titleError) setTitleError(""); }}
            placeholder="What's on your mind?"
            placeholderTextColor={COLORS.textTertiary}
            style={{
              fontFamily: FONTS.playfairRegular,
              fontSize: 20,
              color: COLORS.text,
              backgroundColor: COLORS.surfaceSecondary,
              borderRadius: 12,
              paddingHorizontal: 16,
              paddingVertical: 14,
              borderWidth: 1,
              borderColor: titleError ? COLORS.danger : COLORS.border,
            }}
          />
          {!!titleError && (
            <Text style={{ fontFamily: FONTS.dmSansRegular, fontSize: 12, color: COLORS.danger, marginTop: 4 }}>
              {titleError}
            </Text>
          )}
        </View>

        {/* Body */}
        <View>
          <Text style={{ fontFamily: FONTS.dmSansMedium, fontSize: 13, color: COLORS.textSecondary, marginBottom: 6 }}>
            Your thoughts
          </Text>
          <TextInput
            value={body}
            onChangeText={(t) => { setBody(t); if (bodyError) setBodyError(""); }}
            placeholder="Write freely..."
            placeholderTextColor={COLORS.textTertiary}
            multiline
            textAlignVertical="top"
            style={{
              fontFamily: FONTS.dmSansRegular,
              fontSize: 16,
              color: COLORS.text,
              backgroundColor: COLORS.surfaceSecondary,
              borderRadius: 12,
              paddingHorizontal: 16,
              paddingVertical: 14,
              minHeight: 200,
              lineHeight: 24,
              borderWidth: 1,
              borderColor: bodyError ? COLORS.danger : COLORS.border,
            }}
          />
          {!!bodyError && (
            <Text style={{ fontFamily: FONTS.dmSansRegular, fontSize: 12, color: COLORS.danger, marginTop: 4 }}>
              {bodyError}
            </Text>
          )}
        </View>

        {/* Photo */}
        {photoUri ? (
          <View style={{ borderRadius: 12, overflow: "hidden" }}>
            <Image
              source={{ uri: photoUri }}
              style={{ width: "100%", height: 200 }}
              contentFit="cover"
            />
            <AnimatedPressable
              onPress={handleRemovePhoto}
              style={{
                position: "absolute",
                top: 10,
                right: 10,
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: "rgba(0,0,0,0.55)",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <X size={16} color="#fff" />
            </AnimatedPressable>
          </View>
        ) : (
          <AnimatedPressable
            onPress={handlePickPhoto}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              borderRadius: 12,
              borderWidth: 1.5,
              borderColor: COLORS.border,
              borderStyle: "dashed",
              paddingVertical: 16,
              backgroundColor: COLORS.surfaceSecondary,
            }}
          >
            <Camera size={20} color={COLORS.primary} />
            <Text style={{ fontFamily: FONTS.dmSansMedium, fontSize: 15, color: COLORS.primary }}>
              Add photo
            </Text>
          </AnimatedPressable>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
