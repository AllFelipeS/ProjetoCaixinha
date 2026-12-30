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
  margin-bottom: 28px;
`;

export const Title = styled.Text`
  font-size: 28px;
  font-weight: 700;
  color: ${colors.text};
  margin-bottom: 6px;
`;

export const Subtitle = styled.Text`
  font-size: 15px;
  color: ${colors.primary};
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
