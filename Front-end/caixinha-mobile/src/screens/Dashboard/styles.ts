import { Platform, StatusBar } from 'react-native';
import styled from 'styled-components/native';
import { colors } from '../../theme/colors';

const androidTopInset =
  Platform.OS === 'android' ? StatusBar.currentHeight ?? 24 : 0;

export const Container = styled.View`
  flex: 1;
  background-color: ${colors.background};
  padding-top: ${androidTopInset}px;
`;

export const Header = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding-horizontal: 20px;
  padding-vertical: 16px;
  border-bottom-width: 1px;
  border-bottom-color: ${colors.border};
`;

export const HeaderBrand = styled.View`
  flex: 1;
  flex-direction: row;
  align-items: center;
  gap: 10px;
  margin-right: 8px;
`;

export const HeaderIconContainer = styled.View`
  width: 30px;
  height: 30px;
  border-radius: 15px;
  overflow: hidden;
  align-items: center;
  justify-content: center;
  background-color: #1E4DDB;
`;

export const HeaderIcon = styled.Image`
  width: 66px;
  height: 66px;
  margin-left: -3px;
  margin-top: -2px;
`;

export const HeaderTitleGroup = styled.View`
  flex: 1;
`;

export const HeaderTitle = styled.Text`
  font-size: 20px;
  font-weight: 700;
  color: ${colors.text};
`;

export const LoggedInText = styled.Text`
  font-size: 12px;
  color: ${colors.textMuted};
  margin-top: 1px;
`;

export const HeaderActions = styled.View`
  flex-direction: row;
  align-items: center;
  gap: 4px;
`;

export const SettingsButton = styled.Pressable`
  width: 36px;
  height: 36px;
  border-radius: 18px;
  align-items: center;
  justify-content: center;
`;

export const LogoutButton = styled.Pressable`
  padding-vertical: 6px;
  padding-horizontal: 10px;
`;

export const LogoutText = styled.Text`
  font-size: 14px;
  font-weight: 600;
  color: ${colors.primary};
`;

export const SummaryCard = styled.View`
  margin-horizontal: 20px;
  margin-top: 16px;
  margin-bottom: 12px;
  padding: 16px;
  border-radius: 16px;
  border-width: 1px;
  border-color: ${colors.border};
  background-color: ${colors.surface};
`;

export const SummaryInfo = styled.View`
  width: 100%;
`;

export const SummaryActionsRow = styled.View`
  flex-direction: row;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
`;

export const SummaryLabel = styled.Text`
  font-size: 12px;
  font-weight: 600;
  color: ${colors.textMuted};
  text-transform: uppercase;
  margin-bottom: 4px;
`;

interface SummaryTotalProps {
  $isLimitReached?: boolean;
}

export const SummaryTotal = styled.Text<SummaryTotalProps>`
  font-size: 22px;
  font-weight: 700;
  color: ${({ $isLimitReached }) =>
    $isLimitReached ? colors.danger : colors.text};
`;

export const LimitWarningText = styled.Text`
  font-size: 12px;
  font-weight: 600;
  color: ${colors.danger};
  margin-top: 4px;
`;

export const ExportButton = styled.Pressable`
  flex: 1.25;
  min-height: 40px;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  padding-vertical: 9px;
  padding-horizontal: 10px;
  border-radius: 12px;
  border-width: 1px;
  border-color: ${colors.success};
  background-color: ${colors.successLight};
  gap: 5px;
`;

export const ExportButtonText = styled.Text`
  font-size: 13px;
  font-weight: 600;
  color: ${colors.success};
  flex-shrink: 1;
`;

export const CloseCycleButton = styled.Pressable`
  flex: 0.95;
  min-height: 40px;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  padding-vertical: 9px;
  padding-horizontal: 10px;
  border-radius: 12px;
  border-width: 1px;
  border-color: ${colors.dangerBorder};
  background-color: ${colors.background};
  gap: 5px;
`;

export const CloseCycleButtonText = styled.Text`
  font-size: 13px;
  font-weight: 600;
  color: ${colors.danger};
  flex-shrink: 1;
`;

export const TableHeader = styled.View`
  flex-direction: row;
  align-items: center;
  padding-horizontal: 20px;
  padding-vertical: 10px;
  border-top-width: 1px;
  border-bottom-width: 1px;
  border-color: ${colors.border};
  background-color: ${colors.surface};
`;

export const HeaderColDate = styled.Text`
  width: 88px;
  font-size: 12px;
  font-weight: 700;
  color: ${colors.textMuted};
  text-transform: uppercase;
`;

export const HeaderColDesc = styled.Text`
  flex: 1;
  font-size: 12px;
  font-weight: 700;
  color: ${colors.textMuted};
  text-transform: uppercase;
  padding-horizontal: 8px;
`;

export const HeaderColAmount = styled.Text`
  width: 96px;
  font-size: 12px;
  font-weight: 700;
  color: ${colors.textMuted};
  text-transform: uppercase;
  text-align: right;
`;

export const TableRow = styled.Pressable`
  flex-direction: row;
  align-items: center;
  padding-horizontal: 20px;
  padding-vertical: 14px;
  border-bottom-width: 1px;
  border-bottom-color: ${colors.border};
  background-color: ${colors.background};
`;

export const CellDate = styled.Text`
  width: 88px;
  font-size: 13px;
  color: ${colors.textMuted};
`;

export const CellDesc = styled.Text`
  flex: 1;
  font-size: 14px;
  color: ${colors.text};
  padding-horizontal: 8px;
`;

export const CellAmount = styled.Text`
  width: 96px;
  font-size: 14px;
  font-weight: 600;
  color: ${colors.text};
  text-align: right;
`;

export const EmptyContainer = styled.View`
  padding-vertical: 48px;
  padding-horizontal: 24px;
  align-items: center;
`;

export const EmptyText = styled.Text`
  font-size: 14px;
  color: ${colors.textMuted};
  text-align: center;
`;

export const ErrorBanner = styled.View`
  margin-horizontal: 20px;
  margin-bottom: 8px;
  padding: 10px 12px;
  border-radius: 12px;
  background-color: ${colors.dangerLight};
  border-width: 1px;
  border-color: ${colors.dangerBorder};
`;

export const ErrorBannerText = styled.Text`
  font-size: 13px;
  color: ${colors.danger};
`;

export const BottomBar = styled.View`
  padding-horizontal: 20px;
  padding-top: 12px;
  padding-bottom: 24px;
  border-top-width: 1px;
  border-top-color: ${colors.border};
  background-color: ${colors.background};
  align-items: center;
`;

export const BottomActionsRow = styled.View`
  flex-direction: row;
  align-items: center;
  width: 100%;
  max-width: 360px;
  gap: 12px;
`;

export const CameraActionButton = styled.Pressable`
  flex: 1;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  height: 52px;
  border-radius: 12px;
  background-color: ${colors.primary};
  gap: 8px;
`;

export const CameraActionText = styled.Text`
  font-size: 16px;
  font-weight: 700;
  color: ${colors.background};
`;

export const GalleryActionButton = styled.Pressable`
  width: 52px;
  height: 52px;
  border-radius: 26px;
  border-width: 1.5px;
  border-color: ${colors.primary};
  background-color: ${colors.background};
  align-items: center;
  justify-content: center;
`;

/* Modal da Câmera */

export const ModalRoot = styled.View`
  flex: 1;
  width: 100%;
  height: 100%;
  background-color: #000000;
`;

export const CameraOverlay = styled.View`
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
`;

export const OverlayTop = styled.View`
  flex: 1;
  background-color: rgba(0, 0, 0, 0.55);
  justify-content: flex-end;
  align-items: center;
  padding-bottom: 16px;
  padding-horizontal: 24px;
`;

export const OverlayHint = styled.Text`
  color: ${colors.background};
  font-size: 14px;
  font-weight: 500;
  text-align: center;
`;

export const OverlayMiddleRow = styled.View`
  flex-direction: row;
  height: 58%;
`;

export const OverlaySideMask = styled.View`
  width: 24px;
  background-color: rgba(0, 0, 0, 0.55);
`;

export const ScanFrame = styled.View`
  flex: 1;
  border-width: 2px;
  border-color: ${colors.background};
  border-radius: 16px;
  background-color: transparent;
`;

export const OverlayBottom = styled.View`
  flex: 1.2;
  background-color: rgba(0, 0, 0, 0.55);
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding-horizontal: 28px;
  padding-bottom: 12px;
`;

export const ModalCancelButton = styled.Pressable`
  min-width: 76px;
  padding-vertical: 10px;
`;

export const ModalCancelText = styled.Text`
  color: ${colors.background};
  font-size: 16px;
  font-weight: 600;
`;

export const CaptureOuterButton = styled.Pressable`
  width: 74px;
  height: 74px;
  border-radius: 37px;
  border-width: 4px;
  border-color: ${colors.background};
  align-items: center;
  justify-content: center;
  background-color: rgba(255, 255, 255, 0.15);
`;

export const CaptureInnerCircle = styled.View`
  width: 56px;
  height: 56px;
  border-radius: 28px;
  background-color: ${colors.background};
`;

export const ModalRightSpacer = styled.View`
  min-width: 76px;
`;

/* Modal de Nova Nota */

export const FormModalOverlay = styled.KeyboardAvoidingView`
  flex: 1;
  background-color: rgba(0, 0, 0, 0.5);
`;

export const FormModalScroll = styled.ScrollView.attrs({
  contentContainerStyle: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 120,
  },
  keyboardShouldPersistTaps: 'handled',
  showsVerticalScrollIndicator: false,
})`
  flex: 1;
`;

interface AutofillViewProps {
  importantForAutofill?:
    | 'auto'
    | 'no'
    | 'noExcludeDescendants'
    | 'yes'
    | 'yesExcludeDescendants';
}

export const FormModalCard = styled.View<AutofillViewProps>`
  width: 100%;
  max-width: 400px;
  align-self: center;
  background-color: ${colors.background};
  border-radius: 16px;
  padding: 20px;
`;

export const PreviewHeader = styled.View`
  flex-direction: row;
  align-items: center;
  margin-bottom: 18px;
  padding-bottom: 14px;
  border-bottom-width: 1px;
  border-bottom-color: ${colors.border};
`;

export const PhotoThumb = styled.Image`
  width: 56px;
  height: 56px;
  border-radius: 12px;
  background-color: ${colors.surface};
  margin-right: 12px;
`;

export const PreviewTextGroup = styled.View`
  flex: 1;
`;

export const FormModalTitle = styled.Text`
  font-size: 18px;
  font-weight: 700;
  color: ${colors.text};
  margin-bottom: 2px;
`;

export const PreviewSubtitle = styled.Text`
  font-size: 13px;
  font-weight: 600;
  color: ${colors.success};
`;

export const RemovePhotoButton = styled.TouchableOpacity`
  flex-direction: row;
  align-items: center;
  align-self: flex-start;
  gap: 4px;
  margin-top: 6px;
  padding-vertical: 2px;
`;

export const RemovePhotoButtonText = styled.Text`
  font-size: 12px;
  font-weight: 600;
  color: ${colors.danger};
`;

export const ReplacePhotoRow = styled.View`
  flex-direction: row;
  gap: 8px;
  margin-top: 10px;
`;

export const ReplacePhotoButton = styled.TouchableOpacity`
  flex: 1;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 38px;
  border-radius: 10px;
  border-width: 1px;
  border-color: ${colors.primary};
  background-color: ${colors.background};
`;

export const ReplacePhotoButtonText = styled.Text`
  font-size: 13px;
  font-weight: 600;
  color: ${colors.primary};
`;

export const ModalFieldGroup = styled.View<AutofillViewProps>`
  margin-bottom: 14px;
`;

export const ModalLabel = styled.Text`
  font-size: 14px;
  font-weight: 600;
  color: ${colors.text};
  margin-bottom: 6px;
`;

interface ModalInputProps {
  $isFocused: boolean;
}

export const ModalInput = styled.TextInput<ModalInputProps>`
  height: 48px;
  border-radius: 12px;
  background-color: ${colors.background};
  color: ${colors.text};
  font-size: 15px;
  border-width: ${({ $isFocused }) => ($isFocused ? '2px' : '1px')};
  border-color: ${({ $isFocused }) =>
    $isFocused ? colors.primary : colors.border};
  padding-horizontal: ${({ $isFocused }) => ($isFocused ? '11px' : '12px')};
`;

export const ModalTextArea = styled.TextInput<ModalInputProps>`
  min-height: 76px;
  border-radius: 12px;
  background-color: ${colors.background};
  color: ${colors.text};
  font-size: 15px;
  border-width: ${({ $isFocused }) => ($isFocused ? '2px' : '1px')};
  border-color: ${({ $isFocused }) =>
    $isFocused ? colors.primary : colors.border};
  padding-horizontal: ${({ $isFocused }) => ($isFocused ? '11px' : '12px')};
  padding-vertical: ${({ $isFocused }) => ($isFocused ? '9px' : '10px')};
`;

export const AmountFieldButton = styled.TouchableOpacity<ModalInputProps>`
  height: 48px;
  border-radius: 12px;
  background-color: ${colors.background};
  border-width: ${({ $isFocused }) => ($isFocused ? '2px' : '1px')};
  border-color: ${({ $isFocused }) =>
    $isFocused ? colors.primary : colors.border};
  padding-horizontal: ${({ $isFocused }) => ($isFocused ? '11px' : '12px')};
  justify-content: center;
`;

interface AmountFieldTextProps {
  $hasValue: boolean;
}

export const AmountFieldText = styled.Text<AmountFieldTextProps>`
  font-size: 16px;
  font-weight: 600;
  color: ${({ $hasValue }) => ($hasValue ? colors.text : colors.textMuted)};
`;

export const KeypadContainer = styled.View`
  margin-top: 10px;
  padding: 10px;
  border-radius: 12px;
  border-width: 1px;
  border-color: ${colors.border};
  background-color: ${colors.background};
`;

export const KeypadRow = styled.View`
  flex-direction: row;
  gap: 8px;
  margin-bottom: 8px;
`;

export const KeypadKey = styled.TouchableOpacity`
  flex: 1;
  height: 46px;
  border-radius: 10px;
  background-color: ${colors.surface};
  border-width: 1px;
  border-color: ${colors.border};
  align-items: center;
  justify-content: center;
`;

export const KeypadKeyText = styled.Text`
  font-size: 18px;
  font-weight: 600;
  color: ${colors.text};
`;

export const KeypadActionKeyText = styled.Text`
  font-size: 13px;
  font-weight: 600;
  color: ${colors.textMuted};
`;

export const KeypadDoneButton = styled.TouchableOpacity`
  height: 40px;
  border-radius: 10px;
  background-color: ${colors.primary};
  align-items: center;
  justify-content: center;
`;

export const KeypadDoneButtonText = styled.Text`
  font-size: 14px;
  font-weight: 700;
  color: ${colors.background};
`;

export const ModalErrorText = styled.Text`
  color: ${colors.danger};
  font-size: 13px;
  font-weight: 500;
  margin-bottom: 12px;
`;

export const ModalActionsRow = styled.View`
  flex-direction: row;
  gap: 10px;
  margin-top: 4px;
`;

export const ModalSecondaryButton = styled.Pressable`
  flex: 1;
  height: 48px;
  border-radius: 12px;
  border-width: 1px;
  border-color: ${colors.border};
  background-color: ${colors.surface};
  align-items: center;
  justify-content: center;
`;

export const ModalSecondaryButtonText = styled.Text`
  font-size: 15px;
  font-weight: 600;
  color: ${colors.textMuted};
`;

interface ModalPrimaryButtonProps {
  $disabled: boolean;
}

export const ModalPrimaryButton = styled.Pressable<ModalPrimaryButtonProps>`
  flex: 1.3;
  height: 48px;
  border-radius: 12px;
  background-color: ${colors.primary};
  opacity: ${({ $disabled }) => ($disabled ? 0.7 : 1)};
  align-items: center;
  justify-content: center;
`;

export const ModalPrimaryButtonText = styled.Text`
  font-size: 15px;
  font-weight: 700;
  color: ${colors.background};
`;

/* Modais de Confirmação (Fechamento / Saída) */

export const ConfirmModalOverlay = styled.View`
  flex: 1;
  background-color: rgba(0, 0, 0, 0.5);
  justify-content: center;
  padding-horizontal: 20px;
`;

export const ConfirmModalCard = styled.View`
  width: 100%;
  max-width: 400px;
  align-self: center;
  background-color: ${colors.background};
  border-radius: 16px;
  padding: 20px;
`;

export const ConfirmModalTitle = styled.Text`
  font-size: 18px;
  font-weight: 700;
  color: ${colors.text};
  margin-bottom: 10px;
`;

export const ConfirmModalDescription = styled.Text`
  font-size: 14px;
  line-height: 20px;
  color: ${colors.textMuted};
  margin-bottom: 18px;
`;

interface ModalDangerButtonProps {
  $disabled: boolean;
}

export const ModalDangerButton = styled.Pressable<ModalDangerButtonProps>`
  flex: 1.3;
  height: 48px;
  border-radius: 12px;
  background-color: ${colors.danger};
  opacity: ${({ $disabled }) => ($disabled ? 0.7 : 1)};
  align-items: center;
  justify-content: center;
`;

export const ModalDangerButtonText = styled.Text`
  font-size: 15px;
  font-weight: 700;
  color: ${colors.background};
`;

/* Modal de Visualização de Imagem em Tela Cheia */

export const ImagePreviewBackdrop = styled.Pressable`
  flex: 1;
  background-color: rgba(0, 0, 0, 0.92);
  align-items: center;
  justify-content: center;
  padding-horizontal: 16px;
`;

export const ImagePreviewCloseButton = styled.TouchableOpacity`
  position: absolute;
  top: ${androidTopInset + 16}px;
  right: 16px;
  z-index: 2;
  flex-direction: row;
  align-items: center;
  gap: 4px;
  padding-vertical: 8px;
  padding-horizontal: 12px;
  border-radius: 20px;
  background-color: rgba(255, 255, 255, 0.16);
`;

export const ImagePreviewDeleteButton = styled.TouchableOpacity`
  position: absolute;
  top: ${androidTopInset + 16}px;
  left: 16px;
  z-index: 2;
  flex-direction: row;
  align-items: center;
  gap: 4px;
  padding-vertical: 8px;
  padding-horizontal: 12px;
  border-radius: 20px;
  background-color: rgba(220, 38, 38, 0.85);
`;

export const ImagePreviewCloseText = styled.Text`
  color: ${colors.background};
  font-size: 14px;
  font-weight: 600;
`;

export const ImagePreviewBox = styled.Pressable`
  width: 100%;
  height: 80%;
  align-items: center;
  justify-content: center;
`;

export const ImagePreviewPhoto = styled.Image`
  width: 100%;
  height: 100%;
`;

/* Modal de Configurações */

export const SettingsModalHeader = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
`;

export const SettingsModalTitle = styled.Text`
  font-size: 18px;
  font-weight: 700;
  color: ${colors.text};
`;

export const SettingsCloseButton = styled.Pressable`
  width: 32px;
  height: 32px;
  border-radius: 16px;
  align-items: center;
  justify-content: center;
  background-color: ${colors.surface};
`;

export const AccountSummaryCard = styled.View`
  padding: 14px;
  border-radius: 12px;
  border-width: 1px;
  border-color: ${colors.border};
  background-color: ${colors.surface};
  margin-bottom: 16px;
  gap: 6px;
`;

export const AccountSummaryHeading = styled.Text`
  font-size: 11px;
  font-weight: 700;
  color: ${colors.textMuted};
  text-transform: uppercase;
  margin-bottom: 2px;
`;

export const AccountSummaryRow = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
`;

export const AccountSummaryLabel = styled.Text`
  font-size: 13px;
  color: ${colors.textMuted};
`;

export const AccountSummaryValue = styled.Text`
  flex: 1;
  font-size: 13px;
  font-weight: 600;
  color: ${colors.text};
  text-align: right;
`;

export const SettingsActionsList = styled.View`
  gap: 10px;
  margin-bottom: 18px;
`;

export const SettingsActionItem = styled.Pressable`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  padding-vertical: 12px;
  padding-horizontal: 14px;
  border-radius: 12px;
  border-width: 1px;
  border-color: ${colors.border};
  background-color: ${colors.background};
`;

export const SettingsActionLeft = styled.View`
  flex-direction: row;
  align-items: center;
  gap: 10px;
`;

export const SettingsActionText = styled.Text`
  font-size: 15px;
  font-weight: 600;
  color: ${colors.text};
`;

export const SettingsFooterText = styled.Text`
  font-size: 12px;
  color: ${colors.textMuted};
  text-align: center;
`;
