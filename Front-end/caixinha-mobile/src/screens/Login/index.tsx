/** @format */

import React, { ComponentRef, useRef, useState } from "react";
import { ActivityIndicator, Alert, Platform } from "react-native";
import { api, saveToken } from "../../services/api";
import { colors } from "../../theme/colors";
import {
  BrandIcon,
  BrandIconContainer,
  BrandRow,
  Container,
  DeveloperBrand,
  DeveloperFooter,
  DeveloperText,
  ErrorText,
  FieldGroup,
  FooterLinkButton,
  FooterLinkText,
  ForgotPasswordButton,
  ForgotPasswordText,
  FormWrapper,
  Header,
  Input,
  Label,
  MainContent,
  ScrollContent,
  SubmitButton,
  SubmitButtonText,
  Subtitle,
  Title,
} from "./styles";

export interface AuthUser {
  id: string;
  name: string;
  company?: string;
  email?: string;
  login: string;
  role: "admin" | "user";
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
}

interface LoginScreenProps {
  onLoginSuccess?: (data: LoginResponse) => void;
  onNavigateToRegister?: () => void;
  onNavigateToForgotPassword?: () => void;
}

type FocusedField = "login" | "password" | null;

const appIcon = require("../../../assets/IconNota.jpeg");

export function LoginScreen({
  onLoginSuccess,
  onNavigateToRegister,
  onNavigateToForgotPassword,
}: LoginScreenProps) {
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [focusedField, setFocusedField] = useState<FocusedField>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const passwordInputRef = useRef<ComponentRef<typeof Input>>(null);

  async function handleLogin() {
    const trimmedLogin = login.trim();

    if (!trimmedLogin || !password) {
      setError("Preencha login e senha para continuar.");
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const response = await api.post<LoginResponse>("/auth/login", {
        login: trimmedLogin,
        password,
      });

      const { token, user } = response.data;
      await saveToken(String(token), user);

      if (onLoginSuccess) {
        onLoginSuccess({ token: String(token), user });
      } else {
        Alert.alert(
          "Login realizado",
          `Bem-vindo, ${user?.name || trimmedLogin}!`,
        );
      }
    } catch (err: any) {
      console.log(
        "DETALHE ERRO LOGIN:",
        err?.response?.status,
        err?.response?.data || err?.message,
      );
      const errorMessage =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Erro inesperado ao realizar login";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Container behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollContent>
        <MainContent>
          <FormWrapper>
          <Header>
            <BrandRow>
              <BrandIconContainer>
                <BrandIcon source={appIcon} resizeMode="cover" />
              </BrandIconContainer>
              <Title>NotaFácil</Title>
            </BrandRow>
            <Subtitle>Controle de gastos pessoais</Subtitle>
          </Header>

          <FieldGroup>
            <Label>Login</Label>
            <Input
              $isFocused={focusedField === "login"}
              value={login}
              onChangeText={(text) => {
                setLogin(text);
                if (error) setError(null);
              }}
              onFocus={() => setFocusedField("login")}
              onBlur={() => setFocusedField(null)}
              placeholder="Digite seu login de acesso"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
              editable={!loading}
              onSubmitEditing={() => passwordInputRef.current?.focus()}
            />
          </FieldGroup>

          <FieldGroup>
            <Label>Senha</Label>
            <Input
              ref={passwordInputRef}
              $isFocused={focusedField === "password"}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (error) setError(null);
              }}
              onFocus={() => setFocusedField("password")}
              onBlur={() => setFocusedField(null)}
              placeholder="Digite sua senha"
              placeholderTextColor={colors.textMuted}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              editable={!loading}
              onSubmitEditing={handleLogin}
            />
          </FieldGroup>

          {onNavigateToForgotPassword ? (
            <ForgotPasswordButton
              onPress={onNavigateToForgotPassword}
              disabled={loading}
            >
              <ForgotPasswordText>Esqueci minha senha?</ForgotPasswordText>
            </ForgotPasswordButton>
          ) : null}

          {error ? <ErrorText>{error}</ErrorText> : null}

          <SubmitButton
            onPress={handleLogin}
            disabled={loading}
            $disabled={loading}
            style={({ pressed }) => ({
              backgroundColor: pressed ? colors.primaryPressed : colors.primary,
            })}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <SubmitButtonText>Entrar</SubmitButtonText>
            )}
          </SubmitButton>

          {onNavigateToRegister ? (
            <FooterLinkButton onPress={onNavigateToRegister} disabled={loading}>
              <FooterLinkText>Não tem conta? Cadastre-se</FooterLinkText>
            </FooterLinkButton>
          ) : null}
          </FormWrapper>
        </MainContent>

        <DeveloperFooter>
          <DeveloperText>
            Desenvolvido por <DeveloperBrand>AFPS Digital</DeveloperBrand>
          </DeveloperText>
        </DeveloperFooter>
      </ScrollContent>
    </Container>
  );
}
