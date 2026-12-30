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
  AppState,
  AppStateStatus,
  BackHandler,
  FlatList,
  Keyboard,
  LayoutRectangle,
  Linking,
  Modal,
  Platform,
  Share,
  TouchableOpacity,
} from "react-native";
import { API_ORIGIN, api, getStoredUser } from "../../services/api";
import { colors } from "../../theme/colors";
import { ForgotPasswordScreen } from "../ForgotPassword";
import type { AuthUser } from "../Login";
import {
  AccountSummaryCard,
  AccountSummaryHeading,
  AccountSummaryLabel,
  AccountSummaryRow,
  AccountSummaryValue,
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
  HeaderActions,
  HeaderBrand,
  HeaderColAmount,
  HeaderColDate,
  HeaderColDesc,
  HeaderIcon,
  HeaderIconContainer,
  HeaderTitle,
  HeaderTitleGroup,
  ImagePreviewBackdrop,
  ImagePreviewBox,
  ImagePreviewCloseButton,
  ImagePreviewCloseText,
  ImagePreviewDeleteButton,
  ImagePreviewPhoto,
  KeypadActionKeyText,
  KeypadContainer,
  KeypadDoneButton,
  KeypadDoneButtonText,
  KeypadKey,
  KeypadKeyText,
  KeypadRow,
  LimitWarningText,
  LoggedInText,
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
  RemovePhotoButton,
  RemovePhotoButtonText,
  ReplacePhotoButton,
  ReplacePhotoButtonText,
  ReplacePhotoRow,
  ScanFrame,
  SettingsActionItem,
  SettingsActionLeft,
  SettingsActionsList,
  SettingsActionText,
  SettingsButton,
  SettingsCloseButton,
  SettingsFooterText,
  SettingsModalHeader,
  SettingsModalTitle,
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

function formatWhatsappMessage(
  rawText: string,
  company?: string | null,
  receiptsList: ReceiptItem[] = [],
): string {
  let text = rawText;

  const cleanCompany = typeof company === "string" ? company.trim() : "";
  if (cleanCompany && !/^Empresa:/m.test(text)) {
    if (text.startsWith("*Nota Fácil*\n")) {
      text = text.replace(
        "*Nota Fácil*\n",
        `*Nota Fácil*\nEmpresa: *${cleanCompany}*\n`,
      );
    } else {
      text = `Empresa: *${cleanCompany}*\n${text}`;
    }
  }

  text = text
    .replace(/^(\s*)Valor:\s*/gm, "$1💰 *Valor:* ")
    .replace(/^(\s*)Obs\.:\s*/gm, "$1📝 *Observação:* ")
    .replace(/^(\s*)Foto:\s*/gm, "$1📷 *Foto:* ");

  const urlToId = new Map<string, string>();
  for (const note of receiptsList) {
    if (note.imageUrl && note._id) {
      urlToId.set(note.imageUrl.trim(), note._id);
    }
  }

  text = text.replace(
    /^(\s*📷 \*Foto:\*\s*)(https?:\/\/\S+)$/gm,
    (fullMatch, prefix: string, url: string) => {
      if (url.includes("/f/")) {
        return fullMatch;
      }
      const noteId = urlToId.get(url.trim());
      if (noteId && API_ORIGIN) {
        return `${prefix}${API_ORIGIN}/f/${noteId}`;
      }
      return fullMatch;
    },
  );

  return text;
}

const LIMIT_AMOUNT = 200;
const MAX_CROP_WIDTH = 1080;
const SUPPORT_EMAIL = "alfelipesilva1992@gmail.com";
const appIcon = require("../../../assets/IconNota.jpeg");
const appConfig = require("../../../app.json");
const APP_VERSION: string = appConfig?.expo?.version || "1.0.0";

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

  const [deleteAllModalVisible, setDeleteAllModalVisible] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);
  const [deleteAllError, setDeleteAllError] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const [closeError, setCloseError] = useState<string | null>(null);

  const [isLogoutModalVisible, setIsLogoutModalVisible] = useState(false);
  const [isSettingsModalVisible, setIsSettingsModalVisible] = useState(false);
  const [isForgotPasswordModalVisible, setIsForgotPasswordModalVisible] =
    useState(false);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [previewImageUri, setPreviewImageUri] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [awaitingWhatsAppReturn, setAwaitingWhatsAppReturn] = useState(false);
  const [isPostExportModalVisible, setIsPostExportModalVisible] =
    useState(false);

  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const formModalScrollRef = useRef<ComponentRef<typeof FormModalScroll>>(null);
  const dateInputRef = useRef<ComponentRef<typeof ModalInput>>(null);
  const cameraLayoutRef = useRef<LayoutRectangle | null>(null);
  const middleRowLayoutRef = useRef<LayoutRectangle | null>(null);
  const scanFrameLayoutRef = useRef<LayoutRectangle | null>(null);
  const replacingPhotoInModalRef = useRef(false);
  const appStateRef = useRef<AppStateStatus>(
    (AppState.currentState as AppStateStatus) || "active",
  );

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
    let active = true;
    getStoredUser<AuthUser>()
      .then((user) => {
        if (active) {
          setCurrentUser(user);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextAppState) => {
      const previousState = appStateRef.current;
      appStateRef.current = nextAppState;

      if (
        awaitingWhatsAppReturn &&
        previousState !== "active" &&
        nextAppState === "active"
      ) {
        setAwaitingWhatsAppReturn(false);
        setCloseError(null);
        setIsPostExportModalVisible(true);
      }
    });

    return () => subscription.remove();
  }, [awaitingWhatsAppReturn]);

  useEffect(() => {
    const onBackPress = () => {
      if (previewImageUri) {
        setPreviewImageUri(null);
        return true;
      }

      if (isPostExportModalVisible) {
        if (!closing) {
          setIsPostExportModalVisible(false);
          setCloseError(null);
        }
        return true;
      }

      if (isLogoutModalVisible) {
        setIsLogoutModalVisible(false);
        return true;
      }

      if (isForgotPasswordModalVisible) {
        setIsForgotPasswordModalVisible(false);
        return true;
      }

      if (isSettingsModalVisible) {
        setIsSettingsModalVisible(false);
        return true;
      }

      if (deleteAllModalVisible) {
        if (!deletingAll) {
          setDeleteAllModalVisible(false);
          setDeleteAllError(null);
        }
        return true;
      }

      if (cameraVisible) {
        if (!capturing) {
          replacingPhotoInModalRef.current = false;
          setCameraVisible(false);
        }
        return true;
      }

      if (newReceiptVisible) {
        if (!saving) {
          setNewReceiptVisible(false);
          setEditingReceipt(null);
          setCapturedPhotoUri(null);
          setRemoveImage(false);
          setDescription("");
          setAmountDigits("");
          setShowKeypad(false);
          setDateInput("");
          setComment("");
          setFocusedField(null);
          setSaveError(null);
          replacingPhotoInModalRef.current = false;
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
    closing,
    deleteAllModalVisible,
    deletingAll,
    isForgotPasswordModalVisible,
    isLogoutModalVisible,
    isPostExportModalVisible,
    isSettingsModalVisible,
    newReceiptVisible,
    previewImageUri,
    saving,
  ]);

  async function handleExportWhatsapp() {
    if (!receipts || receipts.length === 0) {
      Alert.alert("Atenção", "Não há notas adicionadas para exportar.");
      return;
    }

    setExporting(true);
    try {
      const [response, storedUser] = await Promise.all([
        api.get<WhatsappSummaryResponse>("/receipts/whatsapp-summary"),
        getStoredUser<AuthUser>(),
      ]);
      const message = formatWhatsappMessage(
        response.data.text,
        storedUser?.company || currentUser?.company,
        receipts,
      );
      setAwaitingWhatsAppReturn(true);
      await Share.share({
        message,
      });
    } catch (err: any) {
      setAwaitingWhatsAppReturn(false);
      const message =
        err?.response?.data?.message ||
        err?.message ||
        "Erro ao gerar resumo para compartilhamento.";
      Alert.alert("Erro", message);
    } finally {
      setExporting(false);
    }
  }

  function handleOpenDeleteAllModal() {
    if (receipts.length === 0) return;
    setDeleteAllError(null);
    setDeleteAllModalVisible(true);
  }

  function handleCancelDeleteAllModal() {
    if (deletingAll) return;
    setDeleteAllModalVisible(false);
    setDeleteAllError(null);
  }

  async function handleDeleteAllOpenReceipts() {
    setDeleteAllError(null);
    setDeletingAll(true);

    try {
      await api.delete("/receipts/open");
      setReceipts([]);
      setTotalAmount(0);
      setDeleteAllModalVisible(false);
      await fetchReceipts(true);
    } catch (err: any) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Erro ao apagar notas em aberto.";
      setDeleteAllError(message);
    } finally {
      setDeletingAll(false);
    }
  }

  function handleDismissPostExportModal() {
    if (closing) return;
    setIsPostExportModalVisible(false);
    setCloseError(null);
  }

  async function handleCloseReceipts() {
    setCloseError(null);
    setClosing(true);

    try {
      await api.post("/receipts/close");
      setIsPostExportModalVisible(false);
      Alert.alert("Sucesso", "Período encerrado com sucesso!");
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

  async function handleOpenCamera(isReplacingInModal = false) {
    const startCamera = () => {
      replacingPhotoInModalRef.current = isReplacingInModal;
      setCameraReady(false);
      setCameraVisible(true);
    };

    if (permission?.granted) {
      startCamera();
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

    startCamera();
  }

  function handleCloseCameraModal() {
    if (capturing) return;
    replacingPhotoInModalRef.current = false;
    setCameraVisible(false);
  }

  async function handlePickFromGallery(isReplacingInModal = false) {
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

        setCapturedPhotoUri(manipulated.uri);
        setRemoveImage(false);
        setSaveError(null);

        if (!isReplacingInModal) {
          setEditingReceipt(null);
          setDescription("");
          setAmountDigits("");
          setShowKeypad(false);
          setDateInput(formatDateShort(new Date()));
          setComment("");
          setFocusedField(null);
          setNewReceiptVisible(true);
        }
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

        const isReplacing = replacingPhotoInModalRef.current;
        replacingPhotoInModalRef.current = false;

        setCapturedPhotoUri(manipulated.uri);
        setRemoveImage(false);
        setSaveError(null);

        if (!isReplacing) {
          setEditingReceipt(null);
          setDescription("");
          setAmountDigits("");
          setShowKeypad(false);
          setDateInput(formatDateShort(new Date()));
          setComment("");
        }

        setCameraVisible(false);
        setNewReceiptVisible(true);
      }
    } catch (err) {
      console.log("DETALHE ERRO CAPTURA/RECORTE:", err);
      Alert.alert("Erro", "Não foi possível capturar a foto. Tente novamente.");
    } finally {
      setCapturing(false);
    }
  }

  function handleRemoveCurrentPhoto() {
    setCapturedPhotoUri(null);
    setRemoveImage(true);
    setPreviewImageUri(null);
    if (saveError) setSaveError(null);
  }

  function handleOpenEditModal(item: ReceiptItem) {
    const cents = Number.isFinite(item.amount)
      ? Math.round(item.amount * 100)
      : 0;
    replacingPhotoInModalRef.current = false;
    setEditingReceipt(item);
    setCapturedPhotoUri(item.imageUrl || null);
    setRemoveImage(false);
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
    replacingPhotoInModalRef.current = false;
    setNewReceiptVisible(false);
    setEditingReceipt(null);
    setCapturedPhotoUri(null);
    setRemoveImage(false);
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

  async function submitReceipt(confirmDuplicate = false) {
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
        const hasNewLocalImage =
          !!capturedPhotoUri && /^(file|content):/i.test(capturedPhotoUri);

        if (hasNewLocalImage) {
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
          formData.append("comment", trimmedComment);

          await api.put(`/receipts/${editingReceipt._id}`, formData, {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          });
        } else {
          await api.put(`/receipts/${editingReceipt._id}`, {
            description: trimmedDescription,
            amount: parsedAmount,
            comment: trimmedComment,
            date: isoDate,
            ...(removeImage ? { removeImage: true } : {}),
          });
        }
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

        if (confirmDuplicate) {
          formData.append("confirmDuplicate", "true");
        }

        await api.post("/receipts", formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });
      }

      replacingPhotoInModalRef.current = false;
      setNewReceiptVisible(false);
      setEditingReceipt(null);
      setCapturedPhotoUri(null);
      setRemoveImage(false);
      setDescription("");
      setAmountDigits("");
      setShowKeypad(false);
      setDateInput("");
      setComment("");
      setFocusedField(null);

      await fetchReceipts(true);
    } catch (err: any) {
      if (
        err?.response?.status === 409 &&
        err?.response?.data?.requiresConfirmation
      ) {
        Alert.alert(
          "Possível duplicata",
          err.response.data.message ||
            "Você já lançou uma nota com o mesmo valor nesta data. Tem certeza que não é duplicata?",
          [
            { text: "Cancelar", style: "cancel" },
            {
              text: "Salvar mesmo assim",
              onPress: () => {
                submitReceipt(true);
              },
            },
          ],
        );
        return;
      }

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

  function handleSaveReceipt() {
    submitReceipt(false);
  }

  async function handleConfirmLogout() {
    setIsLogoutModalVisible(false);
    await onLogout();
  }

  async function handleContactSupport() {
    const mailtoUrl = `mailto:${SUPPORT_EMAIL}?subject=Suporte%20-%20Nota%20F%C3%A1cil`;
    try {
      await Linking.openURL(mailtoUrl);
    } catch {
      Alert.alert(
        "Fale conosco",
        `Não foi possível abrir o aplicativo de e-mail. Entre em contato pelo endereço ${SUPPORT_EMAIL}.`,
      );
    }
  }

  function handleResetPasswordPress() {
    setIsSettingsModalVisible(false);
    setIsForgotPasswordModalVisible(true);
  }

  return (
    <Container>
      <Header>
        <HeaderBrand>
          <HeaderIconContainer>
            <HeaderIcon source={appIcon} resizeMode="cover" />
          </HeaderIconContainer>
          <HeaderTitleGroup>
            <HeaderTitle>Gastos Pessoais</HeaderTitle>
            {currentUser?.login ? (
              <LoggedInText numberOfLines={1}>
                Logado como: {currentUser.login}
              </LoggedInText>
            ) : null}
          </HeaderTitleGroup>
        </HeaderBrand>
        <HeaderActions>
          <SettingsButton
            onPress={() => setIsSettingsModalVisible(true)}
            accessibilityLabel="Configurações"
            style={({ pressed }) => ({
              backgroundColor: pressed ? colors.surface : "transparent",
            })}
          >
            <Ionicons
              name="settings-outline"
              size={21}
              color={colors.textMuted}
            />
          </SettingsButton>
          <LogoutButton onPress={() => setIsLogoutModalVisible(true)}>
            <LogoutText>Sair</LogoutText>
          </LogoutButton>
        </HeaderActions>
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
                <ExportButtonText
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  Exportar WhatsApp
                </ExportButtonText>
              </>
            )}
          </ExportButton>

          {receipts.length > 0 ? (
            <CloseCycleButton
              onPress={handleOpenDeleteAllModal}
              disabled={deletingAll}
              style={({ pressed }) => ({
                opacity: pressed || deletingAll ? 0.65 : 1,
              })}
            >
              <Ionicons name="trash-outline" size={15} color={colors.danger} />
              <CloseCycleButtonText
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
              >
                Limpar notas
              </CloseCycleButtonText>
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
            onPress={() => handleOpenCamera(false)}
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
            onPress={() => handlePickFromGallery(false)}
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
        presentationStyle="fullScreen"
        statusBarTranslucent
        animationType="none"
        onRequestClose={handleCloseCameraModal}
      >
        <ModalRoot
          style={{ flex: 1, width: "100%", height: "100%" }}
          onLayout={(event) => {
            cameraLayoutRef.current = event.nativeEvent.layout;
          }}
        >
          {cameraVisible ? (
            <CameraView
              ref={cameraRef}
              style={{ flex: 1, width: "100%", height: "100%" }}
              facing="back"
              onCameraReady={() => setCameraReady(true)}
            />
          ) : null}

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
                onPress={handleCloseCameraModal}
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
        visible={newReceiptVisible && !cameraVisible}
        transparent
        animationType="fade"
        onRequestClose={handleCancelNewReceipt}
      >
        <FormModalOverlay
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <FormModalScroll ref={formModalScrollRef}>
            <FormModalCard importantForAutofill="noExcludeDescendants">
              <PreviewHeader>
                {capturedPhotoUri ? (
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => setPreviewImageUri(capturedPhotoUri)}
                    accessibilityLabel="Ampliar foto da nota"
                  >
                    <PhotoThumb
                      source={{ uri: capturedPhotoUri }}
                      resizeMode="cover"
                    />
                  </TouchableOpacity>
                ) : null}
                <PreviewTextGroup>
                  <FormModalTitle>
                    {editingReceipt ? "Editar Nota" : "Nova Nota"}
                  </FormModalTitle>
                  <PreviewSubtitle>
                    {capturedPhotoUri
                      ? editingReceipt
                        ? "Toque na foto para ampliar"
                        : "Foto capturada com sucesso"
                      : "Nenhuma foto selecionada"}
                  </PreviewSubtitle>

                  {capturedPhotoUri ? (
                    <RemovePhotoButton
                      activeOpacity={0.75}
                      disabled={saving}
                      onPress={handleRemoveCurrentPhoto}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={14}
                        color={colors.danger}
                      />
                      <RemovePhotoButtonText>
                        Excluir foto
                      </RemovePhotoButtonText>
                    </RemovePhotoButton>
                  ) : (
                    <ReplacePhotoRow>
                      <ReplacePhotoButton
                        activeOpacity={0.8}
                        disabled={saving || pickingGallery}
                        onPress={() => handleOpenCamera(true)}
                      >
                        <Ionicons
                          name="camera-outline"
                          size={16}
                          color={colors.primary}
                        />
                        <ReplacePhotoButtonText>
                          Tirar Foto
                        </ReplacePhotoButtonText>
                      </ReplacePhotoButton>

                      <ReplacePhotoButton
                        activeOpacity={0.8}
                        disabled={saving || pickingGallery}
                        onPress={() => handlePickFromGallery(true)}
                      >
                        {pickingGallery ? (
                          <ActivityIndicator
                            size="small"
                            color={colors.primary}
                          />
                        ) : (
                          <>
                            <Ionicons
                              name="images-outline"
                              size={16}
                              color={colors.primary}
                            />
                            <ReplacePhotoButtonText>
                              Galeria
                            </ReplacePhotoButtonText>
                          </>
                        )}
                      </ReplacePhotoButton>
                    </ReplacePhotoRow>
                  )}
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
                    setTimeout(() => {
                      formModalScrollRef.current?.scrollToEnd({
                        animated: true,
                      });
                    }, 120);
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
        visible={deleteAllModalVisible}
        transparent
        animationType="fade"
        onRequestClose={handleCancelDeleteAllModal}
      >
        <ConfirmModalOverlay>
          <ConfirmModalCard>
            <ConfirmModalTitle>Limpar todas as notas?</ConfirmModalTitle>
            <ConfirmModalDescription>
              Isso vai excluir permanentemente todas as notas em aberto desta
              lista. Essa ação não pode ser desfeita.
            </ConfirmModalDescription>

            {deleteAllError ? (
              <ModalErrorText>{deleteAllError}</ModalErrorText>
            ) : null}

            <ModalActionsRow>
              <ModalSecondaryButton
                onPress={handleCancelDeleteAllModal}
                disabled={deletingAll}
                style={({ pressed }) => ({
                  opacity: pressed || deletingAll ? 0.65 : 1,
                })}
              >
                <ModalSecondaryButtonText>Cancelar</ModalSecondaryButtonText>
              </ModalSecondaryButton>

              <ModalDangerButton
                onPress={handleDeleteAllOpenReceipts}
                disabled={deletingAll}
                $disabled={deletingAll}
                style={({ pressed }) => ({
                  opacity: pressed || deletingAll ? 0.75 : 1,
                })}
              >
                {deletingAll ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <ModalDangerButtonText>Limpar notas</ModalDangerButtonText>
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

      <Modal
        visible={!!previewImageUri}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewImageUri(null)}
      >
        <ImagePreviewBackdrop onPress={() => setPreviewImageUri(null)}>
          <ImagePreviewDeleteButton
            activeOpacity={0.8}
            onPress={handleRemoveCurrentPhoto}
            accessibilityLabel="Excluir foto atual"
          >
            <Ionicons
              name="trash-outline"
              size={18}
              color={colors.background}
            />
            <ImagePreviewCloseText>Excluir foto</ImagePreviewCloseText>
          </ImagePreviewDeleteButton>

          <ImagePreviewCloseButton
            activeOpacity={0.8}
            onPress={() => setPreviewImageUri(null)}
            accessibilityLabel="Fechar visualização da imagem"
          >
            <Ionicons name="close" size={20} color={colors.background} />
            <ImagePreviewCloseText>Fechar</ImagePreviewCloseText>
          </ImagePreviewCloseButton>

          {previewImageUri ? (
            <ImagePreviewBox onPress={(event) => event.stopPropagation()}>
              <ImagePreviewPhoto
                source={{ uri: previewImageUri }}
                resizeMode="contain"
              />
            </ImagePreviewBox>
          ) : null}
        </ImagePreviewBackdrop>
      </Modal>

      <Modal
        visible={isPostExportModalVisible}
        transparent
        animationType="fade"
        onRequestClose={handleDismissPostExportModal}
      >
        <ConfirmModalOverlay>
          <ConfirmModalCard>
            <ConfirmModalTitle>
              Você enviou o relatório no WhatsApp?
            </ConfirmModalTitle>
            <ConfirmModalDescription>
              Se o envio foi concluído, zere o período agora para evitar somar
              essas notas novamente no próximo relatório.
            </ConfirmModalDescription>

            {closeError ? <ModalErrorText>{closeError}</ModalErrorText> : null}

            <ModalActionsRow>
              <ModalSecondaryButton
                onPress={handleDismissPostExportModal}
                disabled={closing}
                style={({ pressed }) => ({
                  opacity: pressed || closing ? 0.65 : 1,
                })}
              >
                <ModalSecondaryButtonText>
                  Ainda não enviei
                </ModalSecondaryButtonText>
              </ModalSecondaryButton>

              <ModalPrimaryButton
                onPress={handleCloseReceipts}
                disabled={closing}
                $disabled={closing}
                style={({ pressed }) => ({
                  backgroundColor: pressed
                    ? colors.primaryPressed
                    : colors.primary,
                })}
              >
                {closing ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <ModalPrimaryButtonText>
                    Sim, zerar período
                  </ModalPrimaryButtonText>
                )}
              </ModalPrimaryButton>
            </ModalActionsRow>
          </ConfirmModalCard>
        </ConfirmModalOverlay>
      </Modal>

      <Modal
        visible={isSettingsModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsSettingsModalVisible(false)}
      >
        <ConfirmModalOverlay>
          <ConfirmModalCard>
            <SettingsModalHeader>
              <SettingsModalTitle>Configurações</SettingsModalTitle>
              <SettingsCloseButton
                onPress={() => setIsSettingsModalVisible(false)}
                accessibilityLabel="Fechar configurações"
              >
                <Ionicons name="close" size={18} color={colors.textMuted} />
              </SettingsCloseButton>
            </SettingsModalHeader>

            <AccountSummaryCard>
              <AccountSummaryHeading>Conta conectada</AccountSummaryHeading>
              <AccountSummaryRow>
                <AccountSummaryLabel>Nome</AccountSummaryLabel>
                <AccountSummaryValue numberOfLines={1}>
                  {currentUser?.name || "Não informado"}
                </AccountSummaryValue>
              </AccountSummaryRow>
              <AccountSummaryRow>
                <AccountSummaryLabel>Login</AccountSummaryLabel>
                <AccountSummaryValue numberOfLines={1}>
                  {currentUser?.login || "Não informado"}
                </AccountSummaryValue>
              </AccountSummaryRow>
              {currentUser?.email?.trim() ? (
                <AccountSummaryRow>
                  <AccountSummaryLabel>E-mail</AccountSummaryLabel>
                  <AccountSummaryValue numberOfLines={1}>
                    {currentUser.email.trim()}
                  </AccountSummaryValue>
                </AccountSummaryRow>
              ) : null}
              {currentUser?.company?.trim() ? (
                <AccountSummaryRow>
                  <AccountSummaryLabel>Empresa</AccountSummaryLabel>
                  <AccountSummaryValue numberOfLines={1}>
                    {currentUser.company.trim()}
                  </AccountSummaryValue>
                </AccountSummaryRow>
              ) : null}
            </AccountSummaryCard>

            <SettingsActionsList>
              <SettingsActionItem
                onPress={handleContactSupport}
                style={({ pressed }) => ({
                  backgroundColor: pressed ? colors.surface : colors.background,
                })}
              >
                <SettingsActionLeft>
                  <Ionicons
                    name="mail-outline"
                    size={20}
                    color={colors.primary}
                  />
                  <SettingsActionText>Fale conosco</SettingsActionText>
                </SettingsActionLeft>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.textMuted}
                />
              </SettingsActionItem>

              <SettingsActionItem
                onPress={handleResetPasswordPress}
                style={({ pressed }) => ({
                  backgroundColor: pressed ? colors.surface : colors.background,
                })}
              >
                <SettingsActionLeft>
                  <Ionicons
                    name="key-outline"
                    size={20}
                    color={colors.primary}
                  />
                  <SettingsActionText>Redefinir senha</SettingsActionText>
                </SettingsActionLeft>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.textMuted}
                />
              </SettingsActionItem>
            </SettingsActionsList>

            <SettingsFooterText>Nota Fácil • v{APP_VERSION}</SettingsFooterText>
          </ConfirmModalCard>
        </ConfirmModalOverlay>
      </Modal>

      <Modal
        visible={isForgotPasswordModalVisible}
        animationType="slide"
        onRequestClose={() => setIsForgotPasswordModalVisible(false)}
      >
        <ForgotPasswordScreen
          initialEmail={currentUser?.email || ""}
          backButtonLabel="Voltar"
          onBack={() => setIsForgotPasswordModalVisible(false)}
          onSuccess={() => setIsForgotPasswordModalVisible(false)}
        />
      </Modal>
    </Container>
  );
}
