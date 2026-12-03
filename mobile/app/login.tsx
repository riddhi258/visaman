
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from "react-native";
import * as SecureStore from "expo-secure-store";
import { router } from "expo-router";
import { authApi } from "../lib/api";

// Web and native shadow compatibility
const logoShadow = Platform.select({
  web: {
    boxShadow: "0px 4px 12px rgba(79, 70, 229, 0.35)",
  } as any,
  default: {
    shadowColor: "#4f46e5",
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
});

const cardShadow = Platform.select({
  web: {
    boxShadow: "0px 4px 20px rgba(0, 0, 0, 0.06)",
  } as any,
  default: {
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
});

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (loading) return;

    if (!email.trim() || !password.trim()) {
      Alert.alert(
        "Missing fields",
        "Please enter your email and password."
      );
      return;
    }

    setLoading(true);

    try {
      const res = await authApi.login(
        email.trim(),
        password
      );

      const { access_token, profile } = res.data;

      if (!access_token || !profile) {
        throw new Error("Invalid login response from server.");
      }

      await SecureStore.setItemAsync(
        "visman_token",
        access_token
      );

      await SecureStore.setItemAsync(
        "visman_profile",
        JSON.stringify(profile)
      );

      router.replace("/(tabs)/dashboard");
    } catch (err: any) {
      const msg =
        err?.response?.data?.detail ||
        err?.message ||
        "Invalid email or password.";

      Alert.alert("Login failed", msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* Logo */}
      <View style={styles.logoWrap}>
        <View style={styles.logoBox}>
          <Text style={styles.logoIcon}>🌐</Text>
        </View>

        <Text style={styles.logoText}>VISMAN</Text>

        <Text style={styles.logoSub}>
          Visa Management CRM
        </Text>
      </View>

      {/* Login Card */}
      <View style={styles.card}>
        <Text style={styles.title}>Sign in</Text>

        <Text style={styles.subtitle}>
          Enter your credentials to access your dashboard.
        </Text>

        {/* Email */}
        <Text style={styles.label}>Email address</Text>

        <TextInput
          style={styles.input}
          placeholder="you@consultancy.com"
          placeholderTextColor="#9ca3af"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          editable={!loading}
          returnKeyType="next"
        />

        {/* Password */}
        <Text style={styles.label}>Password</Text>

        <TextInput
          style={styles.input}
          placeholder="••••••••"
          placeholderTextColor="#9ca3af"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          editable={!loading}
          returnKeyType="done"
          onSubmitEditing={handleLogin}
        />

        {/* Login Button */}
        <TouchableOpacity
          style={[
            styles.btn,
            loading && styles.btnDisabled,
          ]}
          onPress={handleLogin}
          disabled={loading}
          activeOpacity={0.85}
        >
          {loading ? (
            <ActivityIndicator
              color="#fff"
              size="small"
            />
          ) : (
            <Text style={styles.btnText}>
              Sign in
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Footer */}
      <Text style={styles.foot}>
        Contact your consultancy owner if you need access.
      </Text>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
    justifyContent: "center",
    paddingHorizontal: 24,
  },

  logoWrap: {
    alignItems: "center",
    marginBottom: 32,
  },

  logoBox: {
    width: 52,
    height: 52,
    backgroundColor: "#4f46e5",
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
    ...logoShadow,
  },

  logoIcon: {
    fontSize: 24,
  },

  logoText: {
    fontSize: 22,
    fontWeight: "700",
    color: "#111827",
    letterSpacing: -0.5,
  },

  logoSub: {
    fontSize: 12,
    color: "#9ca3af",
    marginTop: 2,
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 24,
    ...cardShadow,
  },

  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 4,
  },

  subtitle: {
    fontSize: 13,
    color: "#6b7280",
    marginBottom: 20,
  },

  label: {
    fontSize: 12,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 6,
  },

  input: {
    backgroundColor: "#f9fafb",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: "#111827",
    marginBottom: 16,
  },

  btn: {
    backgroundColor: "#4f46e5",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
  },

  btnDisabled: {
    opacity: 0.7,
  },

  btnText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
  },

  foot: {
    textAlign: "center",
    fontSize: 11,
    color: "#9ca3af",
    marginTop: 24,
  },
});
