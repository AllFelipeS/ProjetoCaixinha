/** @format */

import { Ionicons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import React, {
  ComponentRef,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  FlatList,
  Keyboard,
  LayoutRectangle,
  Modal,
  Platform,
  Share,
  StyleSheet,
} from "react-native";
import { api } from "../../services/api";
import { colors } from "../../theme/colors";
import {
  AmountFieldButton,
  AmountFieldText,
  BottomActionsRow,
  BottomBar,
  CameraActionButton,
  CameraActionText,
  CameraOverlay,
  CaptureInnerCircle,
  CaptureOuterButton,
  CellAmount,
  CellDate,
  CellDesc,
  CloseCycleButton,
  CloseCycleButtonText,
  ConfirmModalCard,
  ConfirmModalDescription,
  ConfirmModalOverlay,
  ConfirmModalTitle,
  Container,
  EmptyContainer,
  EmptyText,
  ErrorBanner,
  ErrorBannerText,
  ExportButton,
  ExportButtonText,
  FormModalCard,
  FormModalOverlay,
  FormModalScroll,
  FormModalTitle,
  GalleryActionButton,
  Header,
  HeaderBrand,
  HeaderColAmount,
  HeaderColDate,
  HeaderColDesc,
  HeaderIcon,
  HeaderTitle,
  KeypadActionKeyText,
  KeypadContainer,
  KeypadDoneButton,
  KeypadDoneButtonText,
  KeypadKey,
  KeypadKeyText,
  KeypadRow,
  LimitWarningText,
  LogoutButton,
  LogoutText,
  ModalActionsRow,
  ModalCancelButton,
  ModalCancelText,
  ModalDangerButton,
  ModalDangerButtonText,
  ModalErrorText,
  ModalFieldGroup,
  ModalInput,
  ModalLabel,
  ModalPrimaryButton,
  ModalPrimaryButtonText,
  ModalRightSpacer,
  ModalRoot,
  ModalSecondaryButton,
  ModalSecondaryButtonText,
  ModalTextArea,
  OverlayBottom,
  OverlayHint,
  OverlayMiddleRow,
  OverlaySideMask,
  OverlayTop,
  PhotoThumb,
  PreviewHeader,
  PreviewSubtitle,
  PreviewTextGroup,
  ScanFrame,
  SummaryActionsRow,
  SummaryCard,
  SummaryInfo,
  SummaryLabel,
  SummaryTotal,
  TableHeader,
  TableRow,
} from "./styles";

export interface ReceiptItem {
  _id: string;
  amount: number;
  date?: string;
  capturedAt: string;
  imageUrl: string;
  description?: string;
  comment?: string;
  userName?: string;
}

interface DashboardResponse {
  count: number;
  totalAmount: number;
  receipts: ReceiptItem[];
}

interface WhatsappSummaryResponse {
  text: string;
  totalAmount: number;
  count: number;
}

interface DashboardScreenProps {
  onLogout: () => void | Promise<void>;
}

type ModalFocusedField = "description" | "amount" | "date" | "comment" | null;

function formatCurrency(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  const [intPart, decPart] = safe.toFixed(2).split(".");
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `R$ ${formattedInt},${decPart}`;
}

function formatDigitsToAmount(digits: string): string {
  if (!digits) return "0,00";
  const numeric = parseInt(digits, 10) / 100;
  const [intPart, decPart] = numeric.toFixed(2).split(".");
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${formattedInt},${decPart}`;
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) {
    return "--/--/----";
  }
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

function formatDateShort(dateInput?: string | Date): string {
  const candidate = dateInput ? new Date(dateInput) : new Date();
  const date = Number.isNaN(candidate.getTime()) ? new Date() : candidate;
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = String(date.getFullYear()).slice(-2);
  return `${day}/${month}/${year}`;
}

function formatDateInput(text: string): string {
  const digits = text.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function parseDateToISO(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  if (digits.length !== 6 && digits.length !== 8) {
    return null;
  }

  const day = Number(digits.slice(0, 2));
  const month = Number(digits.slice(2, 4));
  const year =
    digits.length === 6
      ? 2000 + Number(digits.slice(4, 6))
      : Number(digits.slice(4, 8));

  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    year < 1900 ||
    year > 2100
  ) {
    return null;
  }

  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }

  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function resolveMimeType(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

const LIMIT_AMOUNT = 200;
const MAX_CROP_WIDTH = 1080;
const appIcon = require("../../../assets/IconNota.jpeg");

function computeCropRegion(
  photoWidth: number,
  photoHeight: number,
  cameraLayout: LayoutRectangle | null,
  middleRowLayout: LayoutRectangle | null,
  scanFrameLayout: LayoutRectangle | null,
): ImageManipulator.ActionCrop["crop"] | null {
  if (
    !cameraLayout ||
    !middleRowLayout ||
    !scanFrameLayout ||
    cameraLayout.width <= 0 ||
    cameraLayout.height <= 0 ||
    photoWidth <= 0 ||
    photoHeight <= 0
  ) {
    return null;
  }

  const viewW = cameraLayout.width;
  const viewH = cameraLayout.height;

  const frameX = middleRowLayout.x + scanFrameLayout.x;
  const frameY = middleRowLayout.y + scanFrameLayout.y;
  const frameW = scanFrameLayout.width;
  const frameH = scanFrameLayout.height;

  if (frameW <= 0 || frameH <= 0) {
    return null;
  }

  // CameraView renderiza o preview em modo "cover" centralizado dentro da view.
  const scale = Math.max(viewW / photoWidth, viewH / photoHeight);
  const renderedW = photoWidth * scale;
  const renderedH = photoHeight * scale;
  const offsetX = (renderedW - viewW) / 2;
  const offsetY = (renderedH - viewH) / 2;

  const rawOriginX = (frameX + offsetX) / scale;
  const rawOriginY = (frameY + offsetY) / scale;
  const rawWidth = frameW / scale;
  const rawHeight = frameH / scale;

  const originX = Math.max(0, Math.min(Math.round(rawOriginX), photoWidth - 1));
  const originY = Math.max(
    0,
    Math.min(Math.round(rawOriginY), photoHeight - 1),
  );
  const width = Math.max(
    1,
    Math.min(Math.round(rawWidth), photoWidth - originX),
  );
  const height = Math.max(
    1,
    Math.min(Math.round(rawHeight), photoHeight - originY),
  );

  return { originX, originY, width, height };
}

export function DashboardScreen({ onLogout }: DashboardScreenProps) {
  const [receipts, setReceipts] = useState<ReceiptItem[]>([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const isLimitReached = totalAmount >= LIMIT_AMOUNT;
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [cameraVisible, setCameraVisible] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [pickingGallery, setPickingGallery] = useState(false);
  const [capturedPhotoUri, setCapturedPhotoUri] = useState<string | null>(null);

  const [newReceiptVisible, setNewReceiptVisible] = useState(false);
  const [editingReceipt, setEditingReceipt] = useState<ReceiptItem | null>(
    null,
  );
  const [description, setDescription] = useState("");
  const [amountDigits, setAmountDigits] = useState("");
  const [showKeypad, setShowKeypad] = useState(false);
  const [dateInput, setDateInput] = useState("");
  const [comment, setComment] = useState("");
  const [focusedField, setFocusedField] = useState<ModalFocusedField>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [closeModalVisible, setCloseModalVisible] = useState(false);
  const [closing, setClosing] = useState(false);
  const [closeError, setCloseError] = useState<string | null>(null);

  const [isLogoutModalVisible, setIsLogoutModalVisible] = useState(false);

  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const dateInputRef = useRef<ComponentRef<typeof ModalInput>>(null);
  const cameraLayoutRef = useRef<LayoutRectangle | null>(null);
  const middleRowLayoutRef = useRef<LayoutRectangle | null>(null);
  const scanFrameLayoutRef = useRef<LayoutRectangle | null>(null);

  const fetchReceipts = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError(null);

    try {
      const response = await api.get<DashboardResponse>("/receipts/dashboard");
      setReceipts(response.data.receipts ?? []);
      setTotalAmount(response.data.totalAmount ?? 0);
    } catch (err: any) {
      const message =
        err?.response?.data?.message ||
        err?.message ||
        "Não foi possível carregar as notas.";
      setError(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchReceipts(false);
  }, [fetchReceipts]);

  useEffect(() => {
    const onBackPress = () => {
      if (isLogoutModalVisible) {
        setIsLogoutModalVisible(false);
        return true;
      }

      if (closeModalVisible) {
        if (!closing) {
          setCloseModalVisible(false);
          setCloseError(null);
        }
        return true;
      }

      if (newReceiptVisible) {
        if (!saving) {
          setNewReceiptVisible(false);
          setEditingReceipt(null);
          setCapturedPhotoUri(null);
          setDescription("");
          setAmountDigits("");
          setShowKeypad(false);
          setDateInput("");
          setComment("");
          setFocusedField(null);
          setSaveError(null);
        }
        return true;
      }

      if (cameraVisible) {
        if (!capturing) {
          setCameraVisible(false);
        }
        return true;
      }

      setIsLogoutModalVisible(true);
      return true;
    };

    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      onBackPress,
    );

    return () => backHandler.remove();
  }, [
    cameraVisible,
    capturing,
    closeModalVisible,
    closing,
    isLogoutModalVisible,
    newReceiptVisible,
    saving,
  ]);

  async function handleExportWhatsapp() {
    if (!receipts || receipts.length === 0) {
      Alert.alert("Atenção", "Não há notas adicionadas para exportar.");
      return;
    }

    setExporting(true);
    try {
      const response = await api.get<WhatsappSummaryResponse>(
        "/receipts/whatsapp-summary",
      );
      await Share.share({
        message: response.data.text,
      });
    } catch (err: any) {
      const message =
        err?.response?.data?.message ||
        err?.message ||
        "Erro ao gerar resumo para compartilhamento.";
      Alert.alert("Erro", message);
    } finally {
      setExporting(false);
    }
  }

  function handleOpenCloseModal() {
    if (totalAmount === 0) return;
    setCloseError(null);
    setCloseModalVisible(true);
  }

  function handleCancelCloseModal() {
    if (closing) return;
    setCloseModalVisible(false);
    setCloseError(null);
  }

  async function handleCloseReceipts() {
    setCloseError(null);
    setClosing(true);

    try {
      await api.post("/receipts/close");
      setCloseModalVisible(false);
      Alert.alert("Sucesso", "Caixinha zerado com sucesso!");
      await fetchReceipts(true);
    } catch (err: any) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Erro ao fechar caixinha";
      setCloseError(message);
    } finally {
      setClosing(false);
    }
  }

  async function handleOpenCamera() {
    if (permission?.granted) {
      setCameraReady(false);
      setCameraVisible(true);
      return;
    }

    const result = await requestPermission();
    if (!result.granted) {
      Alert.alert(
        "Permissão da câmera",
        "Precisamos do acesso à câmera para fotografar suas notas fiscais. Caso tenha negado permanentemente, habilite nas configurações do aparelho.",
      );
      return;
    }

    setCameraReady(false);
    setCameraVisible(true);
  }

  async function handlePickFromGallery() {
    if (pickingGallery) return;

    const permissionResult =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permissionResult.granted) {
      Alert.alert(
        "Permissão da galeria",
        "Precisamos do acesso à galeria para selecionar prints e comprovantes. Caso tenha negado permanentemente, habilite nas configurações do aparelho.",
      );
      return;
    }

    setPickingGallery(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 0.8,
      });

      const asset = !result.canceled ? result.assets?.[0] : null;
      if (asset?.uri) {
        const actions: ImageManipulator.Action[] =
          !asset.width || asset.width > MAX_CROP_WIDTH
            ? [{ resize: { width: MAX_CROP_WIDTH } }]
            : [];

        const manipulated = await ImageManipulator.manipulateAsync(
          asset.uri,
          actions,
          {
            compress: 0.75,
            format: ImageManipulator.SaveFormat.JPEG,
          },
        );

        setEditingReceipt(null);
        setCapturedPhotoUri(manipulated.uri);
        setDescription("");
        setAmountDigits("");
        setShowKeypad(false);
        setDateInput(formatDateShort(new Date()));
        setComment("");
        setSaveError(null);
        setFocusedField(null);
        setNewReceiptVisible(true);
      }
    } catch (err) {
      console.log("DETALHE ERRO GALERIA:", err);
      Alert.alert(
        "Erro",
        "Não foi possível selecionar a imagem da galeria. Tente novamente.",
      );
    } finally {
      setPickingGallery(false);
    }
  }

  async function handleTakePicture() {
    if (!cameraRef.current || !cameraReady || capturing) return;

    setCapturing(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
      });

      if (photo?.uri) {
        const cropRegion = computeCropRegion(
          photo.width,
          photo.height,
          cameraLayoutRef.current,
          middleRowLayoutRef.current,
          scanFrameLayoutRef.current,
        );

        const actions: ImageManipulator.Action[] = [];
        if (cropRegion) {
          actions.push({ crop: cropRegion });
        }

        const resultingWidth = cropRegion ? cropRegion.width : photo.width;
        if (resultingWidth > MAX_CROP_WIDTH) {
          actions.push({ resize: { width: MAX_CROP_WIDTH } });
        }

        const manipulated = await ImageManipulator.manipulateAsync(
          photo.uri,
          actions,
          {
            compress: 0.75,
            format: ImageManipulator.SaveFormat.JPEG,
          },
        );

        setEditingReceipt(null);
        setCapturedPhotoUri(manipulated.uri);
        setDescription("");
        setAmountDigits("");
        setShowKeypad(false);
        setDateInput(formatDateShort(new Date()));
        setComment("");
        setSaveError(null);
        setCameraVisible(false);
        setTimeout(() => {
          setNewReceiptVisible(true);
        }, 150);
      }
    } catch (err) {
      console.log("DETALHE ERRO CAPTURA/RECORTE:", err);
      Alert.alert("Erro", "Não foi possível capturar a foto. Tente novamente.");
    } finally {
      setCapturing(false);
    }
  }

  function handleOpenEditModal(item: ReceiptItem) {
    const cents = Number.isFinite(item.amount)
      ? Math.round(item.amount * 100)
      : 0;
    setEditingReceipt(item);
    setCapturedPhotoUri(item.imageUrl || null);
    setDescription(item.description || "");
    setAmountDigits(cents > 0 ? String(cents) : "");
    setShowKeypad(false);
    setDateInput(formatDateShort(item.date || item.capturedAt));
    setComment(item.comment || "");
    setFocusedField(null);
    setSaveError(null);
    setNewReceiptVisible(true);
  }

  function handleCancelNewReceipt() {
    if (saving) return;
    setNewReceiptVisible(false);
    setEditingReceipt(null);
    setCapturedPhotoUri(null);
    setDescription("");
    setAmountDigits("");
    setShowKeypad(false);
    setDateInput("");
    setComment("");
    setFocusedField(null);
    setSaveError(null);
  }

  function handleOpenAmountKeypad() {
    if (saving) return;
    Keyboard.dismiss();
    setFocusedField("amount");
    setShowKeypad(true);
  }

  function handleKeypadDigit(digit: string) {
    setAmountDigits((prev) => {
      const next = (prev + digit).replace(/^0+/, "");
      return next.slice(0, 10);
    });
    if (saveError) setSaveError(null);
  }

  function handleKeypadBackspace() {
    setAmountDigits((prev) => prev.slice(0, -1));
    if (saveError) setSaveError(null);
  }

  function handleKeypadClear() {
    setAmountDigits("");
    if (saveError) setSaveError(null);
  }

  function handleCloseKeypad() {
    setShowKeypad(false);
    setFocusedField(null);
  }

  async function handleSaveReceipt() {
    const trimmedDescription = description.trim();
    const parsedAmount = amountDigits ? parseInt(amountDigits, 10) / 100 : 0;
    const isoDate = parseDateToISO(dateInput);

    if (!editingReceipt && !capturedPhotoUri) {
      setSaveError("Nenhuma foto capturada. Tire a foto novamente.");
      return;
    }

    if (!trimmedDescription) {
      setSaveError("Informe a descrição da nota fiscal.");
      return;
    }

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setSaveError("Informe um valor válido maior que zero.");
      return;
    }

    if (!isoDate) {
      setSaveError(
        "Informe uma data válida no formato DD/MM/AA ou DD/MM/AAAA.",
      );
      return;
    }

    setSaveError(null);
    setSaving(true);

    try {
      const trimmedComment = comment.trim();

      if (editingReceipt) {
        await api.put(`/receipts/${editingReceipt._id}`, {
          description: trimmedDescription,
          amount: parsedAmount,
          comment: trimmedComment,
          date: isoDate,
        });
      } else {
        const filename = capturedPhotoUri!.split("/").pop() || "nota.jpg";
        const formData = new FormData();

        formData.append("image", {
          uri: capturedPhotoUri!,
          name: filename,
          type: resolveMimeType(filename),
        } as any);
        formData.append("description", trimmedDescription);
        formData.append("amount", String(parsedAmount));
        formData.append("date", isoDate);

        if (trimmedComment) {
          formData.append("comment", trimmedComment);
        }

        await api.post("/receipts", formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });
      }

      setNewReceiptVisible(false);
      setEditingReceipt(null);
      setCapturedPhotoUri(null);
      setDescription("");
      setAmountDigits("");
      setShowKeypad(false);
      setDateInput("");
      setComment("");
      setFocusedField(null);

      await fetchReceipts(true);
    } catch (err: any) {
      console.log(
        "DETALHE ERRO SALVAR NOTA:",
        err?.response?.status,
        err?.response?.data || err?.message,
      );
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Erro ao salvar a nota fiscal.";
      setSaveError(message);
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmLogout() {
    setIsLogoutModalVisible(false);
    await onLogout();
  }

  return (
    <Container>
      <Header>
        <HeaderBrand>
          <HeaderIcon source={appIcon} resizeMode="cover" />
          <HeaderTitle>Gastos Pessoais</HeaderTitle>
        </HeaderBrand>
        <LogoutButton onPress={() => setIsLogoutModalVisible(true)}>
          <LogoutText>Sair</LogoutText>
        </LogoutButton>
      </Header>

      <SummaryCard>
        <SummaryInfo>
          <SummaryLabel>Total acumulado</SummaryLabel>
          <SummaryTotal $isLimitReached={isLimitReached}>
            {formatCurrency(totalAmount)}
          </SummaryTotal>
          {isLimitReached ? (
            <LimitWarningText>
              {totalAmount > LIMIT_AMOUNT
                ? "* Limite atingido (ultrapassado)"
                : "* Limite atingido"}
            </LimitWarningText>
          ) : null}
        </SummaryInfo>

        <SummaryActionsRow>
          <ExportButton
            onPress={handleExportWhatsapp}
            disabled={exporting}
            style={({ pressed }) => ({
              opacity:
                receipts.length === 0 ? 0.6 : pressed || exporting ? 0.7 : 1,
            })}
          >
            {exporting ? (
              <ActivityIndicator size="small" color={colors.success} />
            ) : (
              <>
                <Ionicons
                  name="logo-whatsapp"
                  size={16}
                  color={colors.success}
                />
                <ExportButtonText>Exportar WhatsApp</ExportButtonText>
              </>
            )}
          </ExportButton>

          {totalAmount > 0 ? (
            <CloseCycleButton
              onPress={handleOpenCloseModal}
              disabled={closing}
              style={({ pressed }) => ({
                opacity: pressed || closing ? 0.65 : 1,
              })}
            >
              <CloseCycleButtonText>Zerar</CloseCycleButtonText>
            </CloseCycleButton>
          ) : null}
        </SummaryActionsRow>
      </SummaryCard>

      {error ? (
        <ErrorBanner>
          <ErrorBannerText>{error}</ErrorBannerText>
        </ErrorBanner>
      ) : null}

      <TableHeader>
        <HeaderColDate>Data</HeaderColDate>
        <HeaderColDesc>Descrição</HeaderColDesc>
        <HeaderColAmount>Valor</HeaderColAmount>
      </TableHeader>

      {loading ? (
        <EmptyContainer>
          <ActivityIndicator size="small" color={colors.primary} />
        </EmptyContainer>
      ) : (
        <FlatList
          data={receipts}
          keyExtractor={(item) => item._id}
          refreshing={refreshing}
          onRefresh={() => fetchReceipts(true)}
          renderItem={({ item }) => (
            <TableRow
              onLongPress={() => handleOpenEditModal(item)}
              delayLongPress={350}
              style={({ pressed }) => ({
                backgroundColor: pressed ? colors.border : colors.background,
              })}
            >
              <CellDate>{formatDate(item.date || item.capturedAt)}</CellDate>
              <CellDesc numberOfLines={1}>
                {item.description?.trim() || "Sem descrição"}
              </CellDesc>
              <CellAmount>{formatCurrency(item.amount)}</CellAmount>
            </TableRow>
          )}
          ListEmptyComponent={
            <EmptyContainer>
              <EmptyText>Nenhuma nota cadastrada ainda.</EmptyText>
            </EmptyContainer>
          }
        />
      )}

      <BottomBar>
        <BottomActionsRow>
          <CameraActionButton
            onPress={handleOpenCamera}
            style={({ pressed }) => ({
              backgroundColor: pressed ? colors.primaryPressed : colors.primary,
            })}
          >
            <Ionicons
              name="camera-outline"
              size={22}
              color={colors.background}
            />
            <CameraActionText>Nova Nota</CameraActionText>
          </CameraActionButton>

          <GalleryActionButton
            onPress={handlePickFromGallery}
            disabled={pickingGallery}
            accessibilityLabel="Adicionar comprovante da galeria"
            style={({ pressed }) => ({
              backgroundColor: pressed ? colors.surface : colors.background,
              opacity: pickingGallery ? 0.65 : 1,
            })}
          >
            {pickingGallery ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Ionicons name="add" size={26} color={colors.primary} />
            )}
          </GalleryActionButton>
        </BottomActionsRow>
      </BottomBar>

      <Modal
        visible={cameraVisible}
        animationType="slide"
        onRequestClose={() => setCameraVisible(false)}
      >
        <ModalRoot
          onLayout={(event) => {
            cameraLayoutRef.current = event.nativeEvent.layout;
          }}
        >
          <CameraView
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            facing="back"
            onCameraReady={() => setCameraReady(true)}
          />

          <CameraOverlay pointerEvents="box-none">
            <OverlayTop>
              <OverlayHint>
                Enquadre a nota fiscal dentro da área demarcada
              </OverlayHint>
            </OverlayTop>

            <OverlayMiddleRow
              pointerEvents="none"
              onLayout={(event) => {
                middleRowLayoutRef.current = event.nativeEvent.layout;
              }}
            >
              <OverlaySideMask />
              <ScanFrame
                onLayout={(event) => {
                  scanFrameLayoutRef.current = event.nativeEvent.layout;
                }}
              />
              <OverlaySideMask />
            </OverlayMiddleRow>

            <OverlayBottom>
              <ModalCancelButton
                onPress={() => setCameraVisible(false)}
                disabled={capturing}
              >
                <ModalCancelText>Cancelar</ModalCancelText>
              </ModalCancelButton>

              <CaptureOuterButton
                onPress={handleTakePicture}
                disabled={!cameraReady || capturing}
                style={({ pressed }) => ({
                  opacity: !cameraReady || capturing || pressed ? 0.65 : 1,
                })}
              >
                {capturing ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <CaptureInnerCircle />
                )}
              </CaptureOuterButton>

              <ModalRightSpacer />
            </OverlayBottom>
          </CameraOverlay>
        </ModalRoot>
      </Modal>

      <Modal
        visible={newReceiptVisible}
        transparent
        animationType="fade"
        onRequestClose={handleCancelNewReceipt}
      >
        <FormModalOverlay
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <FormModalScroll>
            <FormModalCard importantForAutofill="noExcludeDescendants">
              <PreviewHeader>
                {capturedPhotoUri ? (
                  <PhotoThumb
                    source={{ uri: capturedPhotoUri }}
                    resizeMode="cover"
                  />
                ) : null}
                <PreviewTextGroup>
                  <FormModalTitle>
                    {editingReceipt ? "Editar Nota" : "Nova Nota"}
                  </FormModalTitle>
                  <PreviewSubtitle>
                    {editingReceipt
                      ? "Atualize os dados da nota"
                      : "Foto capturada com sucesso"}
                  </PreviewSubtitle>
                </PreviewTextGroup>
              </PreviewHeader>

              <ModalFieldGroup>
                <ModalLabel>Descrição</ModalLabel>
                <ModalInput
                  $isFocused={focusedField === "description"}
                  value={description}
                  onChangeText={(text) => {
                    setDescription(text);
                    if (saveError) setSaveError(null);
                  }}
                  onFocus={() => {
                    setShowKeypad(false);
                    setFocusedField("description");
                  }}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Ex: Almoço equipe, Combustível..."
                  placeholderTextColor={colors.textMuted}
                  returnKeyType="next"
                  editable={!saving}
                  onSubmitEditing={handleOpenAmountKeypad}
                />
              </ModalFieldGroup>

              <ModalFieldGroup importantForAutofill="noExcludeDescendants">
                <ModalLabel>Valor (R$)</ModalLabel>
                <AmountFieldButton
                  activeOpacity={0.8}
                  disabled={saving}
                  $isFocused={showKeypad || focusedField === "amount"}
                  onPress={handleOpenAmountKeypad}
                >
                  <AmountFieldText $hasValue={amountDigits.length > 0}>
                    {`R$ ${formatDigitsToAmount(amountDigits)}`}
                  </AmountFieldText>
                </AmountFieldButton>

                {showKeypad ? (
                  <KeypadContainer>
                    {[
                      ["1", "2", "3"],
                      ["4", "5", "6"],
                      ["7", "8", "9"],
                    ].map((row, rowIndex) => (
                      <KeypadRow key={rowIndex}>
                        {row.map((digit) => (
                          <KeypadKey
                            key={digit}
                            activeOpacity={0.7}
                            onPress={() => handleKeypadDigit(digit)}
                          >
                            <KeypadKeyText>{digit}</KeypadKeyText>
                          </KeypadKey>
                        ))}
                      </KeypadRow>
                    ))}

                    <KeypadRow>
                      <KeypadKey
                        activeOpacity={0.7}
                        onPress={handleKeypadClear}
                      >
                        <KeypadActionKeyText>Limpar</KeypadActionKeyText>
                      </KeypadKey>

                      <KeypadKey
                        activeOpacity={0.7}
                        onPress={() => handleKeypadDigit("0")}
                      >
                        <KeypadKeyText>0</KeypadKeyText>
                      </KeypadKey>

                      <KeypadKey
                        activeOpacity={0.7}
                        onPress={handleKeypadBackspace}
                      >
                        <KeypadKeyText>⌫</KeypadKeyText>
                      </KeypadKey>
                    </KeypadRow>

                    <KeypadDoneButton
                      activeOpacity={0.85}
                      onPress={handleCloseKeypad}
                    >
                      <KeypadDoneButtonText>Concluir</KeypadDoneButtonText>
                    </KeypadDoneButton>
                  </KeypadContainer>
                ) : null}
              </ModalFieldGroup>

              <ModalFieldGroup importantForAutofill="noExcludeDescendants">
                <ModalLabel>Data da nota</ModalLabel>
                <ModalInput
                  ref={dateInputRef}
                  $isFocused={focusedField === "date"}
                  value={dateInput}
                  onChangeText={(text) => {
                    setDateInput(formatDateInput(text));
                    if (saveError) setSaveError(null);
                  }}
                  onFocus={() => {
                    setShowKeypad(false);
                    setFocusedField("date");
                  }}
                  onBlur={() => setFocusedField(null)}
                  placeholder="DD/MM/AA"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="number-pad"
                  inputMode="numeric"
                  autoComplete="off"
                  importantForAutofill="no"
                  autoCorrect={false}
                  spellCheck={false}
                  textContentType="none"
                  maxLength={10}
                  returnKeyType="next"
                  editable={!saving}
                />
              </ModalFieldGroup>

              <ModalFieldGroup>
                <ModalLabel>
                  Comentário (opcional — vai apenas no WhatsApp)
                </ModalLabel>
                <ModalTextArea
                  $isFocused={focusedField === "comment"}
                  value={comment}
                  onChangeText={(text) => {
                    setComment(text);
                    if (saveError) setSaveError(null);
                  }}
                  onFocus={() => {
                    setShowKeypad(false);
                    setFocusedField("comment");
                  }}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Explique aqui detalhes sobre a nota"
                  placeholderTextColor={colors.textMuted}
                  multiline
                  numberOfLines={2}
                  textAlignVertical="top"
                  editable={!saving}
                />
              </ModalFieldGroup>

              {saveError ? <ModalErrorText>{saveError}</ModalErrorText> : null}

              <ModalActionsRow>
                <ModalSecondaryButton
                  onPress={handleCancelNewReceipt}
                  disabled={saving}
                  style={({ pressed }) => ({
                    opacity: pressed || saving ? 0.65 : 1,
                  })}
                >
                  <ModalSecondaryButtonText>Cancelar</ModalSecondaryButtonText>
                </ModalSecondaryButton>

                <ModalPrimaryButton
                  onPress={handleSaveReceipt}
                  disabled={saving}
                  $disabled={saving}
                  style={({ pressed }) => ({
                    backgroundColor: pressed
                      ? colors.primaryPressed
                      : colors.primary,
                  })}
                >
                  {saving ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <ModalPrimaryButtonText>
                      {editingReceipt ? "Salvar Alterações" : "Salvar Nota"}
                    </ModalPrimaryButtonText>
                  )}
                </ModalPrimaryButton>
              </ModalActionsRow>
            </FormModalCard>
          </FormModalScroll>
        </FormModalOverlay>
      </Modal>

      <Modal
        visible={closeModalVisible}
        transparent
        animationType="fade"
        onRequestClose={handleCancelCloseModal}
      >
        <ConfirmModalOverlay>
          <ConfirmModalCard>
            <ConfirmModalTitle>Fechar caixinha e zerar?</ConfirmModalTitle>
            <ConfirmModalDescription>
              {`Você já enviou o resumo no WhatsApp? Ao confirmar, o total acumulado de ${formatCurrency(totalAmount)} será zerado para iniciar um novo ciclo. As notas continuam salvas no histórico.`}
            </ConfirmModalDescription>

            {closeError ? <ModalErrorText>{closeError}</ModalErrorText> : null}

            <ModalActionsRow>
              <ModalSecondaryButton
                onPress={handleCancelCloseModal}
                disabled={closing}
                style={({ pressed }) => ({
                  opacity: pressed || closing ? 0.65 : 1,
                })}
              >
                <ModalSecondaryButtonText>Cancelar</ModalSecondaryButtonText>
              </ModalSecondaryButton>

              <ModalDangerButton
                onPress={handleCloseReceipts}
                disabled={closing}
                $disabled={closing}
                style={({ pressed }) => ({
                  opacity: pressed || closing ? 0.75 : 1,
                })}
              >
                {closing ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <ModalDangerButtonText>
                    Sim, zerar agora
                  </ModalDangerButtonText>
                )}
              </ModalDangerButton>
            </ModalActionsRow>
          </ConfirmModalCard>
        </ConfirmModalOverlay>
      </Modal>

      <Modal
        visible={isLogoutModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsLogoutModalVisible(false)}
      >
        <ConfirmModalOverlay>
          <ConfirmModalCard>
            <ConfirmModalTitle>Deseja realmente sair?</ConfirmModalTitle>
            <ConfirmModalDescription>
              Você precisará informar seu login e senha novamente para acessar
              suas notas.
            </ConfirmModalDescription>

            <ModalActionsRow>
              <ModalSecondaryButton
                onPress={() => setIsLogoutModalVisible(false)}
                style={({ pressed }) => ({
                  opacity: pressed ? 0.65 : 1,
                })}
              >
                <ModalSecondaryButtonText>Cancelar</ModalSecondaryButtonText>
              </ModalSecondaryButton>

              <ModalDangerButton
                onPress={handleConfirmLogout}
                $disabled={false}
                style={({ pressed }) => ({
                  opacity: pressed ? 0.75 : 1,
                })}
              >
                <ModalDangerButtonText>Sim, sair</ModalDangerButtonText>
              </ModalDangerButton>
            </ModalActionsRow>
          </ConfirmModalCard>
        </ConfirmModalOverlay>
      </Modal>
    </Container>
  );
}
