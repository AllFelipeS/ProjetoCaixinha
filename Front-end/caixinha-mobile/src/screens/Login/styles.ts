import styled from 'styled-components/native';
import { colors } from '../../theme/colors';

export const Container = styled.KeyboardAvoidingView`
  flex: 1;
  background-color: ${colors.background};
`;

export const ScrollContent = styled.ScrollView.attrs({
  contentContainerStyle: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 80,
  },
  keyboardShouldPersistTaps: 'handled',
  showsVerticalScrollIndicator: false,
})`
  flex: 1;
  background-color: ${colors.background};
`;

export const MainContent = styled.View`
  flex: 1;
  justify-content: center;
`;

export const FormWrapper = styled.View`
  width: 100%;
  max-width: 400px;
  align-self: center;
`;

export const Header = styled.View`
  margin-bottom: 32px;
`;

export const BrandRow = styled.View`
  flex-direction: row;
  align-items: center;
  gap: 10px;
  margin-bottom: 6px;
`;

export const BrandIconContainer = styled.View`
  width: 44px;
  height: 44px;
  border-radius: 22px;
  overflow: hidden;
  align-items: center;
  justify-content: center;
  background-color: #1E4DDB;
`;

export const BrandIcon = styled.Image`
  width: 96px;
  height: 96px;
  margin-left: -4px;
  margin-top: -2px;
`;

export const Title = styled.Text`
  font-size: 28px;
  font-weight: 700;
  color: ${colors.text};
`;

export const Subtitle = styled.Text`
  font-size: 15px;
  color: ${colors.primary};
  font-weight: 500;
`;

export const FieldGroup = styled.View`
  margin-bottom: 16px;
`;

export const Label = styled.Text`
  font-size: 14px;
  font-weight: 600;
  color: ${colors.text};
  margin-bottom: 6px;
`;

interface InputProps {
  $isFocused: boolean;
}

export const Input = styled.TextInput<InputProps>`
  height: 50px;
  border-radius: 12px;
  background-color: ${colors.background};
  color: ${colors.text};
  font-size: 16px;
  border-width: ${({ $isFocused }) => ($isFocused ? '2px' : '1px')};
  border-color: ${({ $isFocused }) =>
    $isFocused ? colors.primary : colors.border};
  padding-horizontal: ${({ $isFocused }) => ($isFocused ? '13px' : '14px')};
`;

export const ForgotPasswordButton = styled.Pressable`
  align-self: flex-end;
  margin-top: -6px;
  margin-bottom: 12px;
  padding-vertical: 4px;
`;

export const ForgotPasswordText = styled.Text`
  font-size: 13px;
  color: ${colors.primary};
  font-weight: 500;
`;

export const ErrorText = styled.Text`
  color: ${colors.danger};
  font-size: 13px;
  font-weight: 500;
  margin-top: 4px;
  margin-bottom: 12px;
`;

interface SubmitButtonProps {
  $disabled: boolean;
}

export const SubmitButton = styled.Pressable<SubmitButtonProps>`
  height: 52px;
  border-radius: 12px;
  background-color: ${colors.primary};
  opacity: ${({ $disabled }) => ($disabled ? 0.7 : 1)};
  align-items: center;
  justify-content: center;
  margin-top: 8px;
`;

export const SubmitButtonText = styled.Text`
  color: ${colors.background};
  font-size: 16px;
  font-weight: 700;
`;

export const FooterLinkButton = styled.Pressable`
  margin-top: 20px;
  align-items: center;
  padding-vertical: 6px;
`;

export const FooterLinkText = styled.Text`
  font-size: 14px;
  color: ${colors.primary};
  font-weight: 500;
`;

export const DeveloperFooter = styled.View`
  align-items: center;
  padding-top: 24px;
  padding-bottom: 16px;
`;

export const DeveloperText = styled.Text`
  font-size: 12px;
  color: ${colors.textMuted};
`;

export const DeveloperBrand = styled.Text`
  font-size: 12px;
  font-weight: 600;
  color: ${colors.primary};
`;
