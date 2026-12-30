/** @format */

import axios from "axios";
import React, { ComponentRef, useRef, useState } from "react";
import { ActivityIndicator, Alert, Platform } from "react-native";
import { api } from "../../services/api";
import { colors } from "../../theme/colors";
import {
  Container,
  ErrorText,
  FieldGroup,
  FooterLinkButton,
  FooterLinkText,
  FormWrapper,
  Header,
  Input,
  Label,
  ScrollContent,
  SubmitButton,
  SubmitButtonText,
  Subtitle,
  Title,
} from "./styles";

interface RegisterScreenProps {
  onBackToLogin?: () => void;
}

type FocusedField =
  | "name"
  | "company"
  | "email"
  | "login"
  | "password"
  | "confirmPassword"
  | null;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function RegisterScreen({ onBackToLogin }: RegisterScreenProps) {
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [focusedField, setFocusedField] = useState<FocusedField>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scrollViewRef = useRef<ComponentRef<typeof ScrollContent>>(null);
  const companyInputRef = useRef<ComponentRef<typeof Input>>(null);
  const emailInputRef = useRef<ComponentRef<typeof Input>>(null);
  const loginInputRef = useRef<ComponentRef<typeof Input>>(null);
  const passwordInputRef = useRef<ComponentRef<typeof Input>>(null);
  const confirmPasswordInputRef = useRef<ComponentRef<typeof Input>>(null);

  function scrollFormToBottom() {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 120);
  }

  async function handleRegister() {
    const trimmedName = name.trim();
    const trimmedCompany = company.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedLogin = login.trim();

    if (!trimmedCompany) {
      Alert.alert("Atenção", "Informe o nome da empresa.");
      setError("Informe o nome da empresa.");
      return;
    }

    if (
      !trimmedName ||
      !trimmedEmail ||
      !trimmedLogin ||
      !password ||
      !confirmPassword
    ) {
      setError("Preencha todos os campos obrigatórios.");
      return;
    }

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError("Informe um endereço de e-mail válido.");
      return;
    }

    if (password.length < 6) {
      setError("A senha deve ter pelo menos 6 caracteres.");
      return;
    }

    if (password !== confirmPassword) {
      setError("As senhas não conferem.");
      return;
    }

    setError(null);
    setLoading(true);

    try {
      await api.post("/auth/register", {
        name: trimmedName,
        company: trimmedCompany,
        email: trimmedEmail,
        login: trimmedLogin,
        password,
      });

      Alert.alert("Sucesso", "Cadastro realizado com sucesso!");
      onBackToLogin?.();
    } catch (err) {
      if (axios.isAxiosError<{ message?: string }>(err)) {
        const apiMessage = err.response?.data?.message;
        setError(apiMessage || "Não foi possível conectar ao servidor.");
      } else {
        setError("Erro inesperado ao realizar cadastro.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <Container behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollContent ref={scrollViewRef}>
        <FormWrapper>
          <Header>
            <Title>Criar conta</Title>
            <Subtitle>Nota Fácil</Subtitle>
          </Header>

          <FieldGroup>
            <Label>Nome</Label>
            <Input
              $isFocused={focusedField === "name"}
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (error) setError(null);
              }}
              onFocus={() => setFocusedField("name")}
              onBlur={() => setFocusedField(null)}
              placeholder="Seu nome completo"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="words"
              returnKeyType="next"
              editable={!loading}
              onSubmitEditing={() => companyInputRef.current?.focus()}
            />
          </FieldGroup>

          <FieldGroup>
            <Label>Empresa</Label>
            <Input
              ref={companyInputRef}
              $isFocused={focusedField === "company"}
              value={company}
              onChangeText={(text) => {
                setCompany(text);
                if (error) setError(null);
              }}
              onFocus={() => setFocusedField("company")}
              onBlur={() => setFocusedField(null)}
              placeholder="Nome da empresa"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="words"
              returnKeyType="next"
              editable={!loading}
              onSubmitEditing={() => emailInputRef.current?.focus()}
            />
          </FieldGroup>

          <FieldGroup>
            <Label>E-mail</Label>
            <Input
              ref={emailInputRef}
              $isFocused={focusedField === "email"}
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (error) setError(null);
              }}
              onFocus={() => setFocusedField("email")}
              onBlur={() => setFocusedField(null)}
              placeholder="seuemail@exemplo.com"
              placeholderTextColor={colors.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="emailAddress"
              returnKeyType="next"
              editable={!loading}
              onSubmitEditing={() => loginInputRef.current?.focus()}
            />
          </FieldGroup>

          <FieldGroup>
            <Label>Login</Label>
            <Input
              ref={loginInputRef}
              $isFocused={focusedField === "login"}
              value={login}
              onChangeText={(text) => {
                setLogin(text);
                if (error) setError(null);
              }}
              onFocus={() => {
                setFocusedField("login");
                scrollFormToBottom();
              }}
              onBlur={() => setFocusedField(null)}
              placeholder="Usado para entrar"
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
              onFocus={() => {
                setFocusedField("password");
                scrollFormToBottom();
              }}
              onBlur={() => setFocusedField(null)}
              placeholder="Crie uma senha"
              placeholderTextColor={colors.textMuted}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
              editable={!loading}
              onSubmitEditing={() => confirmPasswordInputRef.current?.focus()}
            />
          </FieldGroup>

          <FieldGroup>
            <Label>Confirmar senha</Label>
            <Input
              ref={confirmPasswordInputRef}
              $isFocused={focusedField === "confirmPassword"}
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                if (error) setError(null);
              }}
              onFocus={() => {
                setFocusedField("confirmPassword");
                scrollFormToBottom();
              }}
              onBlur={() => setFocusedField(null)}
              placeholder="Repita a senha"
              placeholderTextColor={colors.textMuted}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              editable={!loading}
              onSubmitEditing={handleRegister}
            />
          </FieldGroup>

          {error ? <ErrorText>{error}</ErrorText> : null}

          <SubmitButton
            onPress={handleRegister}
            disabled={loading}
            $disabled={loading}
            style={({ pressed }) => ({
              backgroundColor: pressed ? colors.primaryPressed : colors.primary,
            })}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <SubmitButtonText>Cadastrar</SubmitButtonText>
            )}
          </SubmitButton>

          {onBackToLogin ? (
            <FooterLinkButton onPress={onBackToLogin} disabled={loading}>
              <FooterLinkText>Já tem uma conta? Entrar</FooterLinkText>
            </FooterLinkButton>
          ) : null}
        </FormWrapper>
      </ScrollContent>
    </Container>
  );
}
