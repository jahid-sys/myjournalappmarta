import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Animated,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { COLORS } from "@/constants/JournalColors";
import { FONTS } from "@/constants/JournalFonts";
import { Apple, Mail, Lock, Eye, EyeOff } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function AuthScreen() {
  const { user, loading, signInWithEmail, signUpWithEmail, signInWithApple, signInWithGoogle } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [socialLoading, setSocialLoading] = useState<"apple" | "google" | null>(null);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
    ]).start();
  }, []);

  useEffect(() => {
    if (user) {
      router.replace("/(tabs)/(home)");
    }
  }, [user]);

  const validateForm = () => {
    let valid = true;
    if (!email.includes("@")) {
      setEmailError("Please enter a valid email address");
      valid = false;
    } else {
      setEmailError("");
    }
    if (password.length < 6) {
      setPasswordError("Password must be at least 6 characters");
      valid = false;
    } else {
      setPasswordError("");
    }
    return valid;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    console.log(`[Auth] ${mode === "signin" ? "Sign in" : "Sign up"} pressed`, { email });
    setSubmitting(true);
    try {
      if (mode === "signin") {
        await signInWithEmail(email, password);
      } else {
        await signUpWithEmail(email, password, name || undefined);
      }
    } catch (err: any) {
      console.error("[Auth] Email auth error:", err);
      Alert.alert(
        mode === "signin" ? "Sign in failed" : "Sign up failed",
        err?.message || "Please check your credentials and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleApple = async () => {
    console.log("[Auth] Apple sign in pressed");
    setSocialLoading("apple");
    try {
      await signInWithApple();
    } catch (err: any) {
      console.error("[Auth] Apple sign in error:", err);
      if (!err?.message?.includes("cancel")) {
        Alert.alert("Apple sign in failed", err?.message || "Please try again.");
      }
    } finally {
      setSocialLoading(null);
    }
  };

  const handleGoogle = async () => {
    console.log("[Auth] Google sign in pressed");
    setSocialLoading("google");
    try {
      await signInWithGoogle();
    } catch (err: any) {
      console.error("[Auth] Google sign in error:", err);
      Alert.alert("Google sign in failed", err?.message || "Please try again.");
    } finally {
      setSocialLoading(null);
    }
  };

  const toggleMode = () => {
    console.log(`[Auth] Toggle mode to ${mode === "signin" ? "signup" : "signin"}`);
    setMode(mode === "signin" ? "signup" : "signin");
    setEmailError("");
    setPasswordError("");
  };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.background, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator color={COLORS.primary} />
      </View>
    );
  }

  const modeLabel = mode === "signin" ? "Sign in" : "Create account";
  const toggleLabel = mode === "signin" ? "Create account" : "Sign in";
  const togglePrompt = mode === "signin" ? "Don't have an account?" : "Already have an account?";

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: insets.top + 20,
          paddingBottom: insets.bottom + 32,
          paddingHorizontal: 24,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
            alignItems: "center",
            marginBottom: 40,
            marginTop: 20,
          }}
        >
          <Text
            style={{
              fontFamily: FONTS.dmSansRegular,
              fontSize: 13,
              letterSpacing: 3,
              color: COLORS.primary,
              marginBottom: 12,
              textTransform: "uppercase",
            }}
          >
            ✦ Marta's Journal ✦
          </Text>
          <Text
            style={{
              fontFamily: FONTS.playfairBold,
              fontSize: 34,
              color: COLORS.text,
              textAlign: "center",
              letterSpacing: -0.5,
              lineHeight: 42,
              marginBottom: 12,
            }}
          >
            {mode === "signin" ? "Welcome back" : "Start your story"}
          </Text>
          <Text
            style={{
              fontFamily: FONTS.dmSansRegular,
              fontSize: 15,
              color: COLORS.textSecondary,
              textAlign: "center",
              lineHeight: 22,
              maxWidth: 280,
            }}
          >
            Your private space to reflect, remember, and grow
          </Text>
        </Animated.View>

        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          {/* Apple Sign In */}
          <AnimatedPressable
            onPress={handleApple}
            disabled={!!socialLoading || submitting}
            style={{
              backgroundColor: "#000",
              borderRadius: 14,
              height: 52,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              marginBottom: 12,
            }}
          >
            {socialLoading === "apple" ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Apple size={20} color="#fff" />
                <Text style={{ fontFamily: FONTS.dmSansMedium, fontSize: 16, color: "#fff" }}>
                  Continue with Apple
                </Text>
              </>
            )}
          </AnimatedPressable>

          {/* Google Sign In */}
          <AnimatedPressable
            onPress={handleGoogle}
            disabled={!!socialLoading || submitting}
            style={{
              backgroundColor: COLORS.surface,
              borderRadius: 14,
              height: 52,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              marginBottom: 24,
              borderWidth: 1.5,
              borderColor: COLORS.border,
              boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            }}
          >
            {socialLoading === "google" ? (
              <ActivityIndicator color={COLORS.primary} size="small" />
            ) : (
              <>
                <Text style={{ fontSize: 18 }}>G</Text>
                <Text style={{ fontFamily: FONTS.dmSansMedium, fontSize: 16, color: COLORS.text }}>
                  Continue with Google
                </Text>
              </>
            )}
          </AnimatedPressable>

          {/* Divider */}
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 24, gap: 12 }}>
            <View style={{ flex: 1, height: 1, backgroundColor: COLORS.border }} />
            <Text style={{ fontFamily: FONTS.dmSansRegular, fontSize: 13, color: COLORS.textTertiary }}>
              or
            </Text>
            <View style={{ flex: 1, height: 1, backgroundColor: COLORS.border }} />
          </View>

          {/* Name field (signup only) */}
          {mode === "signup" && (
            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontFamily: FONTS.dmSansMedium, fontSize: 13, color: COLORS.textSecondary, marginBottom: 6 }}>
                Your name
              </Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="e.g. Marta"
                placeholderTextColor={COLORS.textTertiary}
                autoCapitalize="words"
                style={{
                  backgroundColor: COLORS.surfaceSecondary,
                  borderRadius: 12,
                  paddingHorizontal: 16,
                  paddingVertical: 14,
                  fontFamily: FONTS.dmSansRegular,
                  fontSize: 15,
                  color: COLORS.text,
                  borderWidth: 1,
                  borderColor: COLORS.border,
                }}
              />
            </View>
          )}

          {/* Email */}
          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontFamily: FONTS.dmSansMedium, fontSize: 13, color: COLORS.textSecondary, marginBottom: 6 }}>
              Email address
            </Text>
            <View style={{ position: "relative" }}>
              <TextInput
                value={email}
                onChangeText={(t) => { setEmail(t); if (emailError) setEmailError(""); }}
                onBlur={() => { if (email && !email.includes("@")) setEmailError("Please enter a valid email address"); }}
                placeholder="e.g. marta@example.com"
                placeholderTextColor={COLORS.textTertiary}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                style={{
                  backgroundColor: COLORS.surfaceSecondary,
                  borderRadius: 12,
                  paddingHorizontal: 16,
                  paddingVertical: 14,
                  paddingLeft: 44,
                  fontFamily: FONTS.dmSansRegular,
                  fontSize: 15,
                  color: COLORS.text,
                  borderWidth: 1,
                  borderColor: emailError ? COLORS.danger : COLORS.border,
                }}
              />
              <View style={{ position: "absolute", left: 14, top: 15 }}>
                <Mail size={18} color={COLORS.textTertiary} />
              </View>
            </View>
            {!!emailError && (
              <Text style={{ fontFamily: FONTS.dmSansRegular, fontSize: 12, color: COLORS.danger, marginTop: 4 }}>
                {emailError}
              </Text>
            )}
          </View>

          {/* Password */}
          <View style={{ marginBottom: 24 }}>
            <Text style={{ fontFamily: FONTS.dmSansMedium, fontSize: 13, color: COLORS.textSecondary, marginBottom: 6 }}>
              Password
            </Text>
            <View style={{ position: "relative" }}>
              <TextInput
                value={password}
                onChangeText={(t) => { setPassword(t); if (passwordError) setPasswordError(""); }}
                onBlur={() => { if (password && password.length < 6) setPasswordError("Password must be at least 6 characters"); }}
                placeholder="At least 6 characters"
                placeholderTextColor={COLORS.textTertiary}
                secureTextEntry={!showPassword}
                style={{
                  backgroundColor: COLORS.surfaceSecondary,
                  borderRadius: 12,
                  paddingHorizontal: 16,
                  paddingVertical: 14,
                  paddingLeft: 44,
                  paddingRight: 48,
                  fontFamily: FONTS.dmSansRegular,
                  fontSize: 15,
                  color: COLORS.text,
                  borderWidth: 1,
                  borderColor: passwordError ? COLORS.danger : COLORS.border,
                }}
              />
              <View style={{ position: "absolute", left: 14, top: 15 }}>
                <Lock size={18} color={COLORS.textTertiary} />
              </View>
              <AnimatedPressable
                onPress={() => setShowPassword(!showPassword)}
                style={{ position: "absolute", right: 14, top: 14, padding: 2 }}
              >
                {showPassword ? (
                  <EyeOff size={18} color={COLORS.textTertiary} />
                ) : (
                  <Eye size={18} color={COLORS.textTertiary} />
                )}
              </AnimatedPressable>
            </View>
            {!!passwordError && (
              <Text style={{ fontFamily: FONTS.dmSansRegular, fontSize: 12, color: COLORS.danger, marginTop: 4 }}>
                {passwordError}
              </Text>
            )}
          </View>

          {/* Submit */}
          <AnimatedPressable
            onPress={handleSubmit}
            disabled={submitting || !!socialLoading}
            style={{
              backgroundColor: COLORS.primary,
              borderRadius: 14,
              height: 52,
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 20,
            }}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={{ fontFamily: FONTS.dmSansMedium, fontSize: 16, color: "#fff" }}>
                {modeLabel}
              </Text>
            )}
          </AnimatedPressable>

          {/* Toggle */}
          <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6 }}>
            <Text style={{ fontFamily: FONTS.dmSansRegular, fontSize: 14, color: COLORS.textSecondary }}>
              {togglePrompt}
            </Text>
            <AnimatedPressable onPress={toggleMode}>
              <Text style={{ fontFamily: FONTS.dmSansMedium, fontSize: 14, color: COLORS.primary }}>
                {toggleLabel}
              </Text>
            </AnimatedPressable>
          </View>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
