import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSnackbar } from 'notistack';
import axios from 'axios';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  FormControlLabel,
  IconButton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SendIcon from '@mui/icons-material/Send';
import AddPhotoAlternateOutlinedIcon from '@mui/icons-material/AddPhotoAlternateOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import CheckCircleOutlineOutlinedIcon from '@mui/icons-material/CheckCircleOutlineOutlined';

import GenericDrawer from '@/components/ui/drawer/GenericDrawer';
import { colors } from '@/theme/palette';
import type { Order } from '@/types/order.type';
import type {
  CreateReturnPayload,
  CreateReturnProductPayload,
  FlowOption,
  FlowTerminalAction,
  ReturnForm,
  ReturnFormStep,
  ReturnRequest,
  ReturnScope,
  ReturnSelectedProduct,
  ReturnStepAnswer,
} from '@/types/return.type';
import {
  buildOrderSupportContext,
  getInitialStep,
  getReturnableOrderItems,
  getVisibleOptionsForStep,
  isVisibilityConditionMet,
  type SelectableOrderItem,
} from '@/utils/returnEligibility';
import { returnsService } from '@/services/returns.service';
import {
  filesToImagePreviews,
  revokeImagePreviews,
  type ImagePreview,
} from '@/utils/imageUtils';
import { formatPrice } from '@/utils/format.utils';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function toReturnSelectedProduct(it: SelectableOrderItem): ReturnSelectedProduct {
  const unitPrice =
    typeof it.item.unitPrice === 'string'
      ? parseFloat(it.item.unitPrice)
      : it.item.unitPrice;

  return {
    productId: it.item.productId,
    variantId: it.item.variantId,
    originalIndex: it.originalIndex,
    productName: it.item.name,
    variantLabel: it.item.attributes?.join(' / ') ?? it.item.name,
    sku: it.item.sku ?? null,
    quantity: it.item.quantity,
    unitPrice,
    imageUrl: it.item.imageUrl,
  };
}

function extractErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const raw = err.response?.data?.message as unknown;
    if (Array.isArray(raw)) {
      const joined = raw.filter((x): x is string => typeof x === 'string').join(', ');
      if (joined.length > 0) return joined;
    } else if (typeof raw === 'string' && raw.length > 0) {
      return raw;
    }
  }
  return 'No pudimos enviar la devolución. Intentá de nuevo.';
}

interface TerminalOutcome {
  action: FlowTerminalAction;
  message: string;
  createdReturn?: ReturnRequest;
  shippingDeadlineDays?: number;
}

// ─── Props ───────────────────────────────────────────────────────────────────

export interface SupportReturnDrawerProps {
  order: Order;
  form: ReturnForm;
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

// ─── Component ───────────────────────────────────────────────────────────────

const SupportReturnDrawer: React.FC<SupportReturnDrawerProps> = ({
  order,
  form,
  open,
  onClose,
  onSuccess,
}) => {
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();

  const ctx = useMemo(
    () => buildOrderSupportContext(order, 'DROPSHIPPER', form),
    [order, form],
  );

  const returnableItems = useMemo(() => getReturnableOrderItems(order), [order]);
  const initialStep = useMemo(() => getInitialStep(form, ctx), [form, ctx]);

  // Parent conditionally mounts this component (`{supportOpen && <Drawer />}`),
  // so these initializers run fresh every time the drawer opens. No effect-based
  // reset is needed.
  const [historyStack, setHistoryStack] = useState<string[]>(() =>
    initialStep ? [initialStep.id] : [],
  );
  const [currentStepId, setCurrentStepId] = useState<string>(initialStep?.id ?? '');
  const [answersMap, setAnswersMap] = useState<Record<string, ReturnStepAnswer>>({});
  const [selectedProducts, setSelectedProducts] = useState<ReturnSelectedProduct[]>([]);
  const [imagePreviews, setImagePreviews] = useState<ImagePreview[]>([]);
  const [terminalOutcome, setTerminalOutcome] = useState<TerminalOutcome | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const imagePreviewsRef = useRef<ImagePreview[]>([]);

  // Keep the ref in sync with the latest imagePreviews (only needed by the
  // unmount cleanup below). Effect body writes a ref — not state — so the
  // react-hooks/set-state-in-effect rule is happy.
  useEffect(() => {
    imagePreviewsRef.current = imagePreviews;
  }, [imagePreviews]);

  // Revoke any remaining object URLs on unmount.
  useEffect(() => {
    return () => {
      revokeImagePreviews(imagePreviewsRef.current);
    };
  }, []);

  const currentStep = useMemo(
    () => form.steps.find((s) => s.id === currentStepId),
    [form.steps, currentStepId],
  );

  // ── Navigation ─────────────────────────────────────────────────────────────

  const goBack = () => {
    if (historyStack.length <= 1 || isSubmitting) return;
    const newStack = historyStack.slice(0, -1);
    setHistoryStack(newStack);
    setCurrentStepId(newStack[newStack.length - 1]);
  };

  const goToStep = (stepId: string) => {
    const step = form.steps.find((s) => s.id === stepId);
    if (!step || !step.enabled) return;
    if (!isVisibilityConditionMet(step.visibilityCondition, ctx)) return;
    setHistoryStack((prev) => [...prev, stepId]);
    setCurrentStepId(stepId);
  };

  const proceedWithAnswers = async (
    updatedAnswers: Record<string, ReturnStepAnswer>,
    terminalAction: FlowTerminalAction,
    nextStepId: string | null | undefined,
  ) => {
    if (terminalAction !== 'none') {
      await executeTerminalAction(terminalAction, updatedAnswers);
      return;
    }
    if (nextStepId) {
      goToStep(nextStepId);
      return;
    }
    setTerminalOutcome({ action: 'none', message: 'Flujo finalizado.' });
  };

  // ── Terminal actions ───────────────────────────────────────────────────────

  const executeTerminalAction = async (
    action: FlowTerminalAction,
    answersSnapshot?: Record<string, ReturnStepAnswer>,
  ) => {
    switch (action) {
      case 'create_refund':
        await submitReturn(answersSnapshot);
        return;

      case 'redirect_returns':
        onClose();
        navigate('/dashboard/devoluciones');
        return;

      case 'redirect_products':
        onClose();
        navigate('/dashboard');
        return;

      case 'go_home': {
        const step = getInitialStep(form, ctx);
        setHistoryStack(step ? [step.id] : []);
        setCurrentStepId(step?.id ?? '');
        setAnswersMap({});
        setSelectedProducts([]);
        setImagePreviews((prev) => {
          revokeImagePreviews(prev);
          return [];
        });
        setTerminalOutcome(null);
        return;
      }

      case 'cancel_order':
      case 'submit_shipping_fix':
      case 'submit_problem': {
        const message =
          action === 'cancel_order'
            ? 'Tu solicitud de cancelación fue registrada. Un representante se pondrá en contacto a la brevedad.'
            : action === 'submit_shipping_fix'
              ? 'Tu solicitud de corrección de envío fue registrada. Nuestro equipo la revisará a la brevedad.'
              : 'Tu reporte fue registrado. Nuestro equipo lo revisará a la brevedad.';
        setTerminalOutcome({ action, message });
        return;
      }

      case 'none':
      default:
        setTerminalOutcome({ action: 'none', message: 'Flujo finalizado.' });
        return;
    }
  };

  const submitReturn = async (answersOverride?: Record<string, ReturnStepAnswer>) => {
    setIsSubmitting(true);
    try {
      const effectiveAnswers = answersOverride ?? answersMap;
      const answerValues = Object.values(effectiveAnswers);

      const optionsAnswer = answerValues.find(
        (a) => a.stepType === 'options' && typeof a.selectedOption === 'string',
      );
      const reason = optionsAnswer?.selectedOption ?? 'Devolución';

      const textAnswer = answerValues.find(
        (a) =>
          (a.stepType === 'long_text' || a.stepType === 'short_text') &&
          typeof a.textValue === 'string' &&
          a.textValue.length > 0,
      );
      const explanation = textAnswer?.textValue ?? reason;

      const chosenAll = optionsAnswer
        ? /\btodos?\b/i.test(optionsAnswer.selectedOption ?? '')
        : false;

      const finalSelected: ReturnSelectedProduct[] = chosenAll
        ? returnableItems.map(toReturnSelectedProduct)
        : selectedProducts.length > 0
          ? selectedProducts
          : returnableItems.map(toReturnSelectedProduct);

      const returnScope: ReturnScope =
        finalSelected.length === returnableItems.length
          ? 'all_products'
          : 'partial_products';

      const orderedAnswers: ReturnStepAnswer[] = historyStack
        .map((stepId) => effectiveAnswers[stepId])
        .filter((a): a is ReturnStepAnswer => Boolean(a));

      const selectedProductsPayload: CreateReturnProductPayload[] = finalSelected.map(
        (p) => ({
          variantId: p.variantId,
          productId: p.productId || undefined,
          quantity: p.quantity,
          originalIndex: p.originalIndex,
        }),
      );

      const payload: CreateReturnPayload = {
        orderId: order.id,
        flowId: form.id,
        returnScope,
        reason,
        explanation,
        selectedProducts: selectedProductsPayload,
        answers: orderedAnswers,
        images: imagePreviews.map((p) => ({
          base64: p.base64,
          mimetype: p.mimetype,
        })),
      };

      const created = await returnsService.createReturn(payload);

      enqueueSnackbar('Devolución enviada con éxito.', { variant: 'success' });
      setTerminalOutcome({
        action: 'create_refund',
        message: 'Tu devolución fue registrada correctamente.',
        createdReturn: created,
        shippingDeadlineDays: form.shippingDeadlineBusinessDays,
      });
      onSuccess();
    } catch (err) {
      enqueueSnackbar(extractErrorMessage(err), { variant: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Step handlers ──────────────────────────────────────────────────────────

  const handleOptionClick = (option: FlowOption) => {
    if (!currentStep) return;
    const answer: ReturnStepAnswer = {
      stepId: currentStep.id,
      prompt: currentStep.prompt,
      stepType: currentStep.stepType,
      selectedOption: option.label,
    };
    const updated = { ...answersMap, [currentStep.id]: answer };
    setAnswersMap(updated);
    const nextId = option.nextStepId ?? currentStep.nextStepId ?? null;
    void proceedWithAnswers(updated, option.terminalAction, nextId);
  };

  // Text inputs are controlled directly by `answersMap` — updating on every
  // keystroke. This removes the local `textInput` state + sync effect entirely.
  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!currentStep) return;
    const value = e.target.value;
    setAnswersMap((prev) => ({
      ...prev,
      [currentStep.id]: {
        stepId: currentStep.id,
        prompt: currentStep.prompt,
        stepType: currentStep.stepType,
        textValue: value,
      },
    }));
  };

  const handleTextContinue = () => {
    if (!currentStep) return;
    const value = answersMap[currentStep.id]?.textValue ?? '';
    if (currentStep.required && !value.trim()) {
      enqueueSnackbar('Completá este campo para continuar.', { variant: 'warning' });
      return;
    }
    // Answer already in answersMap (committed on keystrokes); just advance.
    void proceedWithAnswers(
      answersMap,
      currentStep.terminalAction ?? 'none',
      currentStep.nextStepId,
    );
  };

  // Same pattern for multiple_choice — controlled directly from `answersMap`.
  const handleMultipleChoiceToggle = (label: string, checked: boolean) => {
    if (!currentStep) return;
    setAnswersMap((prev) => {
      const currentSelected = prev[currentStep.id]?.selectedOptions ?? [];
      const next = checked
        ? [...currentSelected, label]
        : currentSelected.filter((l) => l !== label);
      return {
        ...prev,
        [currentStep.id]: {
          stepId: currentStep.id,
          prompt: currentStep.prompt,
          stepType: currentStep.stepType,
          selectedOptions: next,
        },
      };
    });
  };

  const handleMultipleChoiceContinue = () => {
    if (!currentStep) return;
    const selected = answersMap[currentStep.id]?.selectedOptions ?? [];
    if (currentStep.required && selected.length === 0) {
      enqueueSnackbar('Seleccioná al menos una opción.', { variant: 'warning' });
      return;
    }
    void proceedWithAnswers(
      answersMap,
      currentStep.terminalAction ?? 'none',
      currentStep.nextStepId,
    );
  };

  const toggleProduct = (it: SelectableOrderItem) => {
    if (isSubmitting) return;
    setSelectedProducts((prev) => {
      const exists = prev.find((p) => p.originalIndex === it.originalIndex);
      if (exists) return prev.filter((p) => p.originalIndex !== it.originalIndex);
      return [...prev, toReturnSelectedProduct(it)];
    });
  };

  const handleSelectAllProducts = () => {
    if (isSubmitting) return;
    const allSelected =
      returnableItems.length > 0 && selectedProducts.length === returnableItems.length;
    if (allSelected) setSelectedProducts([]);
    else setSelectedProducts(returnableItems.map(toReturnSelectedProduct));
  };

  const handleProductSelectorContinue = () => {
    if (!currentStep) return;
    const min = currentStep.productSelectorConfig?.minSelected ?? 1;
    if (selectedProducts.length < min) {
      enqueueSnackbar(
        `Seleccioná al menos ${min} producto${min > 1 ? 's' : ''}.`,
        { variant: 'warning' },
      );
      return;
    }
    const answer: ReturnStepAnswer = {
      stepId: currentStep.id,
      prompt: currentStep.prompt,
      stepType: currentStep.stepType,
      selectedProducts: [...selectedProducts],
    };
    const updated = { ...answersMap, [currentStep.id]: answer };
    setAnswersMap(updated);
    void proceedWithAnswers(
      updated,
      currentStep.terminalAction ?? 'none',
      currentStep.nextStepId,
    );
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const maxImages = currentStep?.imageConfig?.maxImages ?? 5;
    const remaining = maxImages - imagePreviews.length;
    if (remaining <= 0) {
      enqueueSnackbar(`Máximo ${maxImages} imágenes permitidas.`, { variant: 'warning' });
      return;
    }

    const toAdd = files.slice(0, remaining);
    try {
      const previews = await filesToImagePreviews(toAdd);
      setImagePreviews((prev) => [...prev, ...previews]);
    } catch {
      enqueueSnackbar('No pudimos leer las imágenes.', { variant: 'error' });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const removeImage = (id: string) => {
    setImagePreviews((prev) => {
      const found = prev.find((p) => p.id === id);
      if (found) URL.revokeObjectURL(found.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
  };

  const handleImageContinue = () => {
    if (!currentStep) return;
    const cfg = currentStep.imageConfig;
    if (cfg?.required && imagePreviews.length < cfg.minImages) {
      enqueueSnackbar(
        `Subí al menos ${cfg.minImages} imagen${cfg.minImages > 1 ? 'es' : ''}.`,
        { variant: 'warning' },
      );
      return;
    }
    const answer: ReturnStepAnswer = {
      stepId: currentStep.id,
      prompt: currentStep.prompt,
      stepType: currentStep.stepType,
      imageUrls: imagePreviews.map((p) => p.previewUrl),
    };
    const updated = { ...answersMap, [currentStep.id]: answer };
    setAnswersMap(updated);
    void proceedWithAnswers(
      updated,
      currentStep.terminalAction ?? 'none',
      currentStep.nextStepId,
    );
  };

  const handleInfoContinue = () => {
    if (!currentStep) return;
    void executeTerminalAction(currentStep.terminalAction ?? 'none');
  };

  // ── Render helpers ─────────────────────────────────────────────────────────

  const renderStepBody = (step: ReturnFormStep): React.ReactNode => {
    switch (step.stepType) {
      case 'options': {
        const options = getVisibleOptionsForStep(step, ctx);
        return (
          <Stack spacing={1}>
            {options.map((opt) => (
              <Button
                key={opt.id}
                variant="outlined"
                onClick={() => handleOptionClick(opt)}
                disabled={isSubmitting}
                sx={{
                  justifyContent: 'flex-start',
                  textAlign: 'left',
                  py: 1.25,
                  px: 2,
                  borderColor: colors.neutral[300],
                  color: colors.content.strong,
                  '&:hover': {
                    borderColor: colors.brand.orange,
                    bgcolor: colors.neutral[100],
                  },
                }}
              >
                {opt.label}
              </Button>
            ))}
          </Stack>
        );
      }

      case 'multiple_choice': {
        const options = getVisibleOptionsForStep(step, ctx);
        const selectedLabels = answersMap[step.id]?.selectedOptions ?? [];
        return (
          <Stack spacing={0.5}>
            {options.map((opt) => (
              <FormControlLabel
                key={opt.id}
                control={
                  <Checkbox
                    checked={selectedLabels.includes(opt.label)}
                    onChange={(e) =>
                      handleMultipleChoiceToggle(opt.label, e.target.checked)
                    }
                    disabled={isSubmitting}
                  />
                }
                label={opt.label}
              />
            ))}
          </Stack>
        );
      }

      case 'short_text':
      case 'long_text':
        return (
          <TextField
            placeholder={step.placeholder}
            value={answersMap[step.id]?.textValue ?? ''}
            onChange={handleTextChange}
            multiline={step.stepType === 'long_text'}
            minRows={step.stepType === 'long_text' ? 3 : 1}
            fullWidth
            disabled={isSubmitting}
          />
        );

      case 'product_selector': {
        const allowSelectAll = step.productSelectorConfig?.allowSelectAll ?? false;
        const allSelected =
          returnableItems.length > 0 && selectedProducts.length === returnableItems.length;
        return (
          <Stack spacing={1.5}>
            {allowSelectAll && returnableItems.length > 1 && (
              <Button
                variant="text"
                size="small"
                onClick={handleSelectAllProducts}
                disabled={isSubmitting}
                sx={{ alignSelf: 'flex-start' }}
              >
                {allSelected ? 'Deseleccionar todos' : 'Seleccionar todos'}
              </Button>
            )}
            <Stack spacing={1}>
              {returnableItems.map((it) => {
                const checked = selectedProducts.some(
                  (p) => p.originalIndex === it.originalIndex,
                );
                return (
                  <Box
                    key={it.originalIndex}
                    onClick={() => toggleProduct(it)}
                    sx={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 1.5,
                      p: 1.25,
                      border: `1px solid ${checked ? colors.brand.orange : colors.neutral[300]}`,
                      borderRadius: 1.5,
                      cursor: isSubmitting ? 'default' : 'pointer',
                    }}
                  >
                    <Checkbox
                      checked={checked}
                      onChange={() => toggleProduct(it)}
                      onClick={(e) => e.stopPropagation()}
                      disabled={isSubmitting}
                    />
                    {it.item.imageUrl && (
                      <Avatar
                        src={it.item.imageUrl}
                        variant="rounded"
                        sx={{ width: 56, height: 56 }}
                      />
                    )}
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
                        {it.item.name}
                      </Typography>
                      {it.item.attributes && it.item.attributes.length > 0 && (
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ display: 'block' }}
                        >
                          {it.item.attributes.join(' / ')}
                        </Typography>
                      )}
                      <Stack direction="row" spacing={1} sx={{ mt: 0.5 }}>
                        {it.item.sku && (
                          <Typography variant="caption" color="text.secondary">
                            SKU: {it.item.sku}
                          </Typography>
                        )}
                        <Typography variant="caption" color="text.secondary">
                          x{it.item.quantity}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {formatPrice(it.item.unitPrice)}
                        </Typography>
                      </Stack>
                    </Box>
                  </Box>
                );
              })}
            </Stack>
          </Stack>
        );
      }

      case 'image_upload': {
        const cfg = step.imageConfig;
        const maxImages = cfg?.maxImages ?? 5;
        return (
          <Stack spacing={1.5}>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
            <Button
              variant="outlined"
              startIcon={<AddPhotoAlternateOutlinedIcon />}
              onClick={() => fileInputRef.current?.click()}
              disabled={isSubmitting || imagePreviews.length >= maxImages}
            >
              Subir fotos ({imagePreviews.length}/{maxImages})
            </Button>

            {imagePreviews.length > 0 && (
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: 1,
                }}
              >
                {imagePreviews.map((p) => (
                  <Box
                    key={p.id}
                    sx={{
                      position: 'relative',
                      aspectRatio: '1',
                      borderRadius: 1,
                      overflow: 'hidden',
                      border: `1px solid ${colors.neutral[300]}`,
                    }}
                  >
                    <Box
                      component="img"
                      src={p.previewUrl}
                      alt="Preview"
                      sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                    <IconButton
                      size="small"
                      onClick={() => removeImage(p.id)}
                      disabled={isSubmitting}
                      sx={{
                        position: 'absolute',
                        top: 2,
                        right: 2,
                        bgcolor: 'rgba(0,0,0,0.5)',
                        color: colors.white,
                        '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' },
                      }}
                    >
                      <DeleteOutlineOutlinedIcon fontSize="small" />
                    </IconButton>
                  </Box>
                ))}
              </Box>
            )}

            {cfg && cfg.required && (
              <Typography variant="caption" color="text.secondary">
                Subí al menos {cfg.minImages} imagen
                {cfg.minImages > 1 ? 'es' : ''} para continuar.
              </Typography>
            )}
          </Stack>
        );
      }

      case 'info_message':
        return <Alert severity="info">{step.prompt}</Alert>;

      default:
        return null;
    }
  };

  const renderStepFooter = (step: ReturnFormStep): React.ReactNode => {
    if (step.stepType === 'options') return null;
    const onClick =
      step.stepType === 'multiple_choice'
        ? handleMultipleChoiceContinue
        : step.stepType === 'product_selector'
          ? handleProductSelectorContinue
          : step.stepType === 'image_upload'
            ? handleImageContinue
            : step.stepType === 'info_message'
              ? handleInfoContinue
              : handleTextContinue;

    return (
      <Button
        variant="contained"
        onClick={onClick}
        disabled={isSubmitting}
        endIcon={<SendIcon />}
        fullWidth
      >
        Continuar
      </Button>
    );
  };

  // ── Top-level content ──────────────────────────────────────────────────────

  const renderContent = (): React.ReactNode => {
    if (terminalOutcome) {
      return (
        <Stack spacing={2.5}>
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 1.5,
              py: 2,
            }}
          >
            <CheckCircleOutlineOutlinedIcon
              sx={{ fontSize: 64, color: colors.green.main }}
            />
            <Typography variant="h6" sx={{ textAlign: 'center' }}>
              {terminalOutcome.createdReturn
                ? '¡Devolución registrada!'
                : 'Solicitud registrada'}
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ textAlign: 'center' }}
            >
              {terminalOutcome.message}
            </Typography>
          </Box>

          {terminalOutcome.createdReturn && (
            <Box
              sx={{
                bgcolor: colors.neutral[100],
                borderRadius: 2,
                p: 2,
              }}
            >
              <Stack spacing={1}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2" color="text.secondary">
                    Código
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {terminalOutcome.createdReturn.requestCode}
                  </Typography>
                </Box>
                {terminalOutcome.shippingDeadlineDays !== undefined && (
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="body2" color="text.secondary">
                      Plazo para despachar
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {terminalOutcome.shippingDeadlineDays} días hábiles
                    </Typography>
                  </Box>
                )}
              </Stack>
            </Box>
          )}
        </Stack>
      );
    }

    if (!currentStep) {
      return (
        <Alert severity="info">
          No hay pasos disponibles para este pedido.
        </Alert>
      );
    }

    return (
      <Stack spacing={2}>
        <Typography variant="body1" sx={{ fontWeight: 500 }}>
          {currentStep.prompt}
        </Typography>

        {renderStepBody(currentStep)}

        {isSubmitting ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 1 }}>
            <CircularProgress size={24} />
          </Box>
        ) : (
          renderStepFooter(currentStep)
        )}
      </Stack>
    );
  };

  const title = terminalOutcome
    ? terminalOutcome.action === 'create_refund'
      ? 'Devolución registrada'
      : 'Solicitud registrada'
    : form.name || 'Soporte';

  const canGoBack = !terminalOutcome && historyStack.length > 1;

  return (
    <GenericDrawer
      open={open}
      onClose={onClose}
      title={<Typography variant="h6">{title}</Typography>}
      width={480}
      footer={
        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
          <Box>
            {canGoBack && (
              <Button
                startIcon={<ArrowBackIcon />}
                onClick={goBack}
                disabled={isSubmitting}
              >
                Volver
              </Button>
            )}
          </Box>
          <Button variant="contained" onClick={onClose} disabled={isSubmitting}>
            Cerrar
          </Button>
        </Box>
      }
    >
      {renderContent()}
    </GenericDrawer>
  );
};

export default SupportReturnDrawer;