/** @format */

import * as SecureStore from "expo-secure-store";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { DashboardScreen } from "./src/screens/Dashboard";
import { ForgotPasswordScreen } from "./src/screens/ForgotPassword";
import { LoginScreen } from "./src/screens/Login";
import { RegisterScreen } from "./src/screens/Register";
import {
  api,
  removeToken,
  setUnauthorizedHandler,
  TOKEN_STORAGE_KEY,
} from "./src/services/api";
import { colors } from "./src/theme/colors";

type Screen = "login" | "register" | "forgotPassword" | "dashboard";

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>("login");
  const [isLoadingSession, setIsLoadingSession] = useState(true);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setCurrentScreen("login");
    });

    return () => {
      setUnauthorizedHandler(null);
    };
  }, []);

  useEffect(() => {
    async function restoreSession() {
      try {
        const savedToken = await SecureStore.getItemAsync(TOKEN_STORAGE_KEY);

        if (savedToken) {
          api.defaults.headers.common.Authorization = `Bearer ${savedToken}`;
          setCurrentScreen("dashboard");
        }
      } catch (err) {
        console.log("[AUTH] Erro ao restaurar sessão:", err);
      } finally {
        setIsLoadingSession(false);
      }
    }

    restoreSession();
  }, []);

  async function handleLogout() {
    await removeToken();
    setCurrentScreen("login");
  }

  if (isLoadingSession) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar style="dark" />
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      {currentScreen === "login" && (
        <LoginScreen
          onLoginSuccess={() => setCurrentScreen("dashboard")}
          onNavigateToRegister={() => setCurrentScreen("register")}
          onNavigateToForgotPassword={() => setCurrentScreen("forgotPassword")}
        />
      )}
      {currentScreen === "register" && (
        <RegisterScreen onBackToLogin={() => setCurrentScreen("login")} />
      )}
      {currentScreen === "forgotPassword" && (
        <ForgotPasswordScreen
          onBack={() => setCurrentScreen("login")}
          onSuccess={() => setCurrentScreen("login")}
        />
      )}
      {currentScreen === "dashboard" && (
        <DashboardScreen onLogout={handleLogout} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
});
