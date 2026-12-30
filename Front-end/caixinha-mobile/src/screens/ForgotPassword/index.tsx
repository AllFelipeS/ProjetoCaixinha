/** @format */

import axios from "axios";
import React, { ComponentRef, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Platform } from "react-native";
import { api } from "../../services/api";
import { colors } from "../../theme/colors";
import {
  CodeInput,
  Container,
  ErrorText,
  FieldGroup,
  FooterLinkButton,
  FooterLinkText,
  FormWrapper,
  Header,
  InfoBanner,
  InfoBannerText,
  Input,
  Label,
  ScrollContent,
  SecondaryLinkText,
  StepBadge,
  StepBadgeText,
  SubmitButton,
  SubmitButtonText,
  Subtitle,
  Title,
} from "./styles";

interface ForgotPasswordScreenProps {
  initialEmail?: string;
  backButtonLabel?: string;
  onBack: () => void;
  onSuccess: () => void;
}

type FocusedField = "email" | "code" | "newPassword" | "confirmPassword" | null;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ForgotPasswordScreen({
  initialEmail = "",
  backButtonLabel = "Voltar para o login",
  onBack,
  onSuccess,
}: ForgotPasswordScreenProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [focusedField, setFocusedField] = useState<FocusedField>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const scrollViewRef = useRef<ComponentRef<typeof ScrollContent>>(null);
  const newPasswordInputRef = useRef<ComponentRef<typeof Input>>(null);
  const confirmPasswordInputRef = useRef<ComponentRef<typeof Input>>(null);

  useEffect(() => {
    setEmail(initialEmail);
  }, [initialEmail]);

  function scrollFormToBottom() {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 120);
  }

  async function handleRequestCode() {
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      setError("Informe um endereço de e-mail válido.");
      return;
    }

    setError(null);
    setInfoMessage(null);
    setLoading(true);

    try {
      const response = await api.post<{ message?: string }>(
        "/auth/forgot-password",
        { email: trimmedEmail },
      );

      setEmail(trimmedEmail);
      setInfoMessage(
        response.data?.message ||
          "Se esse e-mail estiver cadastrado, enviaremos um código de 6 dígitos.",
      );
      setStep(2);
    } catch (err) {
      if (axios.isAxiosError<{ message?: string }>(err)) {
        setError(
          err.response?.data?.message ||
            "Não foi possível enviar o código. Tente novamente.",
        );
      } else {
        setError("Erro inesperado ao solicitar o código.");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword() {
    const trimmedEmail = email.trim().toLowerCase();
    const cleanCode = code.replace(/\D/g, "").slice(0, 6);

    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      setError("Informe um endereço de e-mail válido.");
      setStep(1);
      return;
    }

    if (cleanCode.length !== 6) {
      setError("Informe o código de 6 dígitos enviado por e-mail.");
      return;
    }

    if (newPassword.length < 6) {
      setError("A nova senha deve ter pelo menos 6 caracteres.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("As senhas não conferem.");
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const response = await api.post<{ message?: string }>(
        "/auth/reset-password",
        {
          email: trimmedEmail,
          code: cleanCode,
          newPassword,
        },
      );

      Alert.alert(
        "Sucesso",
        response.data?.message || "Senha redefinida com sucesso!",
        [
          {
            text: "OK",
            onPress: onSuccess,
          },
        ],
      );
    } catch (err) {
      if (axios.isAxiosError<{ message?: string }>(err)) {
        setError(
          err.response?.data?.message ||
            "Não foi possível redefinir a senha. Verifique o código e tente novamente.",
        );
      } else {
        setError("Erro inesperado ao redefinir a senha.");
      }
    } finally {
      setLoading(false);
    }
  }

  function handleGoToStep2Directly() {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      setError("Informe seu e-mail antes de inserir o código.");
      return;
    }
    setEmail(trimmedEmail);
    setError(null);
    setStep(2);
  }

  return (
    <Container behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollContent ref={scrollViewRef}>
        <FormWrapper>
          <Header>
            <StepBadge>
              <StepBadgeText>Etapa {step} de 2</StepBadgeText>
            </StepBadge>
            <Title>
              {step === 1 ? "Recuperar senha" : "Redefinir senha"}
            </Title>
            <Subtitle>
              {step === 1
                ? "Informe o e-mail cadastrado na sua conta para receber um código de 6 dígitos."
                : `Digite o código enviado para ${email} e escolha sua nova senha.`}
            </Subtitle>
          </Header>

          {step === 1 ? (
            <>
              <FieldGroup>
                <Label>E-mail</Label>
                <Input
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
                  returnKeyType="done"
                  editable={!loading}
                  onSubmitEditing={handleRequestCode}
                />
              </FieldGroup>

              {error ? <ErrorText>{error}</ErrorText> : null}

              <SubmitButton
                onPress={handleRequestCode}
                disabled={loading}
                $disabled={loading}
                style={({ pressed }) => ({
                  backgroundColor: pressed
                    ? colors.primaryPressed
                    : colors.primary,
                })}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <SubmitButtonText>Enviar código</SubmitButtonText>
                )}
              </SubmitButton>

              <FooterLinkButton
                onPress={handleGoToStep2Directly}
                disabled={loading}
              >
                <FooterLinkText>Já tenho um código de 6 dígitos</FooterLinkText>
              </FooterLinkButton>
            </>
          ) : (
            <>
              {infoMessage ? (
                <InfoBanner>
                  <InfoBannerText>{infoMessage}</InfoBannerText>
                </InfoBanner>
              ) : null}

              <FieldGroup>
                <Label>Código de 6 dígitos</Label>
                <CodeInput
                  $isFocused={focusedField === "code"}
                  value={code}
                  onChangeText={(text) => {
                    setCode(text.replace(/\D/g, "").slice(0, 6));
                    if (error) setError(null);
                  }}
                  onFocus={() => setFocusedField("code")}
                  onBlur={() => setFocusedField(null)}
                  placeholder="000000"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="number-pad"
                  maxLength={6}
                  returnKeyType="next"
                  editable={!loading}
                  onSubmitEditing={() => newPasswordInputRef.current?.focus()}
                />
              </FieldGroup>

              <FieldGroup>
                <Label>Nova senha</Label>
                <Input
                  ref={newPasswordInputRef}
                  $isFocused={focusedField === "newPassword"}
                  value={newPassword}
                  onChangeText={(text) => {
                    setNewPassword(text);
                    if (error) setError(null);
                  }}
                  onFocus={() => {
                    setFocusedField("newPassword");
                    scrollFormToBottom();
                  }}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Mínimo de 6 caracteres"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="next"
                  editable={!loading}
                  onSubmitEditing={() =>
                    confirmPasswordInputRef.current?.focus()
                  }
                />
              </FieldGroup>

              <FieldGroup>
                <Label>Confirmar nova senha</Label>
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
                  placeholder="Repita a nova senha"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="done"
                  editable={!loading}
                  onSubmitEditing={handleResetPassword}
                />
              </FieldGroup>

              {error ? <ErrorText>{error}</ErrorText> : null}

              <SubmitButton
                onPress={handleResetPassword}
                disabled={loading}
                $disabled={loading}
                style={({ pressed }) => ({
                  backgroundColor: pressed
                    ? colors.primaryPressed
                    : colors.primary,
                })}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <SubmitButtonText>Redefinir senha</SubmitButtonText>
                )}
              </SubmitButton>

              <FooterLinkButton
                onPress={() => {
                  setError(null);
                  setInfoMessage(null);
                  setStep(1);
                }}
                disabled={loading}
              >
                <FooterLinkText>Reenviar código ou alterar e-mail</FooterLinkText>
              </FooterLinkButton>
            </>
          )}

          <FooterLinkButton onPress={onBack} disabled={loading}>
            <SecondaryLinkText>{backButtonLabel}</SecondaryLinkText>
          </FooterLinkButton>
        </FormWrapper>
      </ScrollContent>
    </Container>
  );
}
