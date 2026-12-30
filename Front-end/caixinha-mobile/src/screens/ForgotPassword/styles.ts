import styled from 'styled-components/native';
import { colors } from '../../theme/colors';

export const Container = styled.KeyboardAvoidingView`
  flex: 1;
  background-color: ${colors.background};
`;

export const ScrollContent = styled.ScrollView.attrs({
  contentContainerStyle: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 140,
  },
  keyboardShouldPersistTaps: 'handled',
  showsVerticalScrollIndicator: false,
})`
  flex: 1;
  background-color: ${colors.background};
`;

export const FormWrapper = styled.View`
  width: 100%;
  max-width: 400px;
  align-self: center;
`;

export const Header = styled.View`
  margin-bottom: 24px;
`;

export const StepBadge = styled.View`
  align-self: flex-start;
  padding-horizontal: 10px;
  padding-vertical: 4px;
  border-radius: 999px;
  background-color: ${colors.surface};
  border-width: 1px;
  border-color: ${colors.border};
  margin-bottom: 12px;
`;

export const StepBadgeText = styled.Text`
  font-size: 12px;
  font-weight: 600;
  color: ${colors.primary};
`;

export const Title = styled.Text`
  font-size: 26px;
  font-weight: 700;
  color: ${colors.text};
  margin-bottom: 6px;
`;

export const Subtitle = styled.Text`
  font-size: 14px;
  line-height: 20px;
  color: ${colors.textMuted};
`;

export const InfoBanner = styled.View`
  padding: 12px 14px;
  border-radius: 12px;
  background-color: ${colors.successLight};
  border-width: 1px;
  border-color: ${colors.success};
  margin-bottom: 18px;
`;

export const InfoBannerText = styled.Text`
  font-size: 13px;
  line-height: 18px;
  color: ${colors.success};
  font-weight: 500;
`;

export const FieldGroup = styled.View`
  margin-bottom: 14px;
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

export const CodeInput = styled(Input)`
  text-align: center;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 8px;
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
  margin-top: 16px;
  align-items: center;
  padding-vertical: 6px;
`;

export const FooterLinkText = styled.Text`
  font-size: 14px;
  color: ${colors.primary};
  font-weight: 500;
`;

export const SecondaryLinkText = styled.Text`
  font-size: 14px;
  color: ${colors.textMuted};
  font-weight: 500;
`;
