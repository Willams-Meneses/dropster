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

// ─── Debug ───────────────────────────────────────────────────────────────────

const LOG = '[ReturnDrawer]';

// ─── Helpers ─────────────────────────────────────────────────────────────────

const RETURN_INTENT_REGEX = /devol|devoluci[oó]n|return|reembolso|refund/i;
const CANCEL_INTENT_REGEX = /cancel/i;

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

function getLatestSelectedOptionLabel(
  answers: Record<string, ReturnStepAnswer>,
  explicitLabel?: string,
): string {
  if (explicitLabel) return explicitLabel;
  const values = Object.values(answers);
  for (let i = values.length - 1; i >= 0; i -= 1) {
    const opt = values[i].selectedOption;
    if (opt && opt.trim().length > 0) return opt;
  }
  return '';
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

  // Log inicial del form y contexto
  useEffect(() => {
    if (!open) return;
    console.log(`${LOG} ── OPEN ─────────────────────────────────────`);
    console.log(`${LOG} order:`, {
      id: order.id,
      channel: order.channel,
      status: order.status,
      subStatuses: order.subOrders.map((s) => s.rawStatus),
    });
    console.log(`${LOG} form:`, {
      id: form.id,
      name: form.name,
      initialStepId: form.initialStepId,
      returnWindowDays: form.returnWindowDays,
      stepsCount: form.steps.length,
    });
    console.log(`${LOG} ctx:`, {
      isWithinReturnWindow: ctx.isWithinReturnWindow,
      wasDispatched: ctx.wasDispatched,
      hasPrintedLabel: ctx.hasPrintedLabel,
      hasReturnableItems: ctx.hasReturnableItems,
      isDeliveredOrder: ctx.isDeliveredOrder,
    });
    console.log(
      `${LOG} returnableItems (${returnableItems.length}):`,
      returnableItems.map((it) => ({
        originalIndex: it.originalIndex,
        name: it.item.name,
        variantId: it.item.variantId,
        subOrderStatus: it.subOrderStatus,
      })),
    );
    console.log(
      `${LOG} initialStep resuelto:`,
      initialStep
        ? {
            id: initialStep.id,
            stepType: initialStep.stepType,
            prompt: initialStep.prompt,
            terminalAction: initialStep.terminalAction,
            nextStepId: initialStep.nextStepId,
          }
        : null,
    );
    console.log(
      `${LOG} TODOS LOS STEPS DEL FORM:`,
      form.steps.map((s) => ({
        id: s.id,
        order: s.order,
        enabled: s.enabled,
        stepType: s.stepType,
        visibilityCondition: s.visibilityCondition,
        terminalAction: s.terminalAction,
        nextStepId: s.nextStepId,
        optionsCount: s.options?.length ?? 0,
      })),
    );
  }, [open, order, form, ctx, returnableItems, initialStep]);

  const [historyStack, setHistoryStack] = useState<string[]>(() =>
    initialStep ? [initialStep.id] : [],
  );
  const [currentStepId, setCurrentStepId] = useState<string>(initialStep?.id ?? '');
  const [answersMap, setAnswersMap] = useState<Record<string, ReturnStepAnswer>>({});
  const [selectedProducts, setSelectedProducts] = useState<ReturnSelectedProduct[]>([]);
  const [imagePreviews, setImagePreviews] = useState<ImagePreview[]>([]);
  const [terminalOutcome, setTerminalOutcome] = useState<TerminalOutcome | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const imagePreviewsRef = useRef<ImagePreview[]>([]);

  useEffect(() => {
    imagePreviewsRef.current = imagePreviews;
  }, [imagePreviews]);

  useEffect(() => {
    return () => {
      revokeImagePreviews(imagePreviewsRef.current);
    };
  }, []);

  const currentStep = useMemo(
    () => form.steps.find((s) => s.id === currentStepId),
    [form.steps, currentStepId],
  );

  // Log cuando cambia el paso actual
  useEffect(() => {
    if (!open) return;
    if (!currentStep) {
      console.log(`${LOG} ⚠️ currentStep es undefined. currentStepId="${currentStepId}"`);
      return;
    }
    console.log(`${LOG} ── STEP ACTUAL ──────────────────────────────`);
    console.log(`${LOG} step:`, {
      id: currentStep.id,
      order: currentStep.order,
      stepType: currentStep.stepType,
      prompt: currentStep.prompt,
      required: currentStep.required,
      terminalAction: currentStep.terminalAction,
      nextStepId: currentStep.nextStepId,
    });
    if (currentStep.stepType === 'options') {
      const visible = getVisibleOptionsForStep(currentStep, ctx);
      console.log(
        `${LOG} opciones visibles (${visible.length}/${(currentStep.options ?? []).length}):`,
        visible.map((o) => ({
          id: o.id,
          label: o.label,
          terminalAction: o.terminalAction,
          nextStepId: o.nextStepId,
          visibilityCondition: o.visibilityCondition,
        })),
      );
    }
  }, [open, currentStep, currentStepId, ctx]);

  // ── Helpers ────────────────────────────────────────────────────────────────

  const isReturnIntent = (
    answers: Record<string, ReturnStepAnswer>,
    latestOptionLabel?: string,
  ): boolean => {
    const label = getLatestSelectedOptionLabel(answers, latestOptionLabel);
    const labelIsCancel =
      Boolean(label) &&
      CANCEL_INTENT_REGEX.test(label) &&
      !RETURN_INTENT_REGEX.test(label);

    let result = false;

    if (!labelIsCancel) {
      if (selectedProducts.length > 0) result = true;
      else {
        const values = Object.values(answers);
        if (values.some((a) => (a.selectedProducts?.length ?? 0) > 0)) {
          result = true;
        } else if (
          values.some(
            (a) => a.selectedOption && RETURN_INTENT_REGEX.test(a.selectedOption),
          )
        ) {
          result = true;
        } else if (label && RETURN_INTENT_REGEX.test(label)) {
          result = true;
        } else {
          const hasProductSelectorStep = historyStack.some(
            (sid) =>
              form.steps.find((s) => s.id === sid)?.stepType === 'product_selector',
          );
          if (
            hasProductSelectorStep &&
            values.some((a) => a.stepType === 'product_selector')
          ) {
            result = true;
          }
        }
      }
    }

    console.log(`${LOG} isReturnIntent ->`, {
      result,
      label,
      labelIsCancel,
      selectedProductsCount: selectedProducts.length,
      answersKeys: Object.keys(answers),
    });
    return result;
  };

  // ── Navigation ─────────────────────────────────────────────────────────────

  const goBack = () => {
    console.log(`${LOG} goBack clicked. historyStack=`, historyStack);
    if (historyStack.length <= 1 || isSubmitting) return;
    setErrorMessage(null);
    const newStack = historyStack.slice(0, -1);
    setHistoryStack(newStack);
    setCurrentStepId(newStack[newStack.length - 1]);
  };

  const goToStep = (stepId: string | null | undefined): boolean => {
    if (!stepId) {
      console.log(`${LOG} goToStep("${stepId}") -> FALSE (empty stepId)`);
      return false;
    }
    const step = form.steps.find((s) => s.id === stepId);
    if (!step) {
      console.log(`${LOG} goToStep("${stepId}") -> FALSE (step not found in form.steps)`);
      return false;
    }
    if (!step.enabled) {
      console.log(`${LOG} goToStep("${stepId}") -> FALSE (step disabled)`);
      return false;
    }
    const condMet = isVisibilityConditionMet(step.visibilityCondition, ctx);
    if (!condMet) {
      console.log(
        `${LOG} goToStep("${stepId}") -> FALSE (visibilityCondition "${step.visibilityCondition}" no se cumple)`,
      );
      return false;
    }
    console.log(`${LOG} goToStep("${stepId}") -> TRUE (navegando)`);
    setHistoryStack((prev) => [...prev, stepId]);
    setCurrentStepId(stepId);
    setErrorMessage(null);
    return true;
  };

  const proceedWithAnswers = async (
    updatedAnswers: Record<string, ReturnStepAnswer>,
    terminalAction: FlowTerminalAction,
    nextStepId: string | null | undefined,
    latestOptionLabel?: string,
  ) => {
    console.log(`${LOG} ── proceedWithAnswers ───────────────────────`);
    console.log(`${LOG} inputs:`, {
      terminalAction,
      nextStepId,
      latestOptionLabel,
      historyStack,
    });

    if (nextStepId) {
      const navigated = goToStep(nextStepId);
      if (navigated) {
        console.log(`${LOG} → navegó a nextStepId="${nextStepId}"`);
        return;
      }
      console.log(
        `${LOG} ⚠️ nextStepId="${nextStepId}" NO navegó (falló goToStep), sigue al fallback`,
      );
    } else {
      console.log(`${LOG} nextStepId vacío/null`);
    }

    if (terminalAction === 'create_refund') {
      console.log(`${LOG} → terminalAction === 'create_refund' → submitReturn()`);
      await submitReturn(updatedAnswers);
      return;
    }

    const label = getLatestSelectedOptionLabel(updatedAnswers, latestOptionLabel);
    const labelIsCancel =
      CANCEL_INTENT_REGEX.test(label) && !RETURN_INTENT_REGEX.test(label);

    if (!labelIsCancel && isReturnIntent(updatedAnswers, latestOptionLabel)) {
      console.log(
        `${LOG} → isReturnIntent=true y label no es cancel → submitReturn() (override terminalAction="${terminalAction}")`,
      );
      await submitReturn(updatedAnswers);
      return;
    }

    if (terminalAction !== 'none') {
      console.log(
        `${LOG} → executeTerminalAction("${terminalAction}") (NO submitReturn)`,
      );
      await executeTerminalAction(terminalAction, updatedAnswers);
      return;
    }

    console.log(`${LOG} → fin de flujo sin acción terminal ("none")`);
    setTerminalOutcome({ action: 'none', message: 'Flujo finalizado.' });
  };

  // ── Terminal actions ───────────────────────────────────────────────────────

  const executeTerminalAction = async (
    action: FlowTerminalAction,
    answersSnapshot?: Record<string, ReturnStepAnswer>,
  ) => {
    console.log(`${LOG} ── executeTerminalAction("${action}") ─────────`);
    switch (action) {
      case 'create_refund':
        console.log(`${LOG} executeTerminalAction: create_refund → submitReturn()`);
        await submitReturn(answersSnapshot);
        return;

      case 'redirect_returns':
        console.log(`${LOG} executeTerminalAction: redirect_returns`);
        onClose();
        navigate('/dashboard/devoluciones');
        return;

      case 'redirect_products':
        console.log(`${LOG} executeTerminalAction: redirect_products`);
        onClose();
        navigate('/dashboard');
        return;

      case 'go_home': {
        console.log(`${LOG} executeTerminalAction: go_home`);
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
        setErrorMessage(null);
        return;
      }

      case 'cancel_order':
      case 'submit_shipping_fix':
      case 'submit_problem': {
        console.log(
          `${LOG} ⚠️ executeTerminalAction: "${action}" → mostrando mensaje informativo (NO POST /returns)`,
        );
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
        console.log(`${LOG} executeTerminalAction: none/default`);
        setTerminalOutcome({ action: 'none', message: 'Flujo finalizado.' });
        return;
    }
  };

  // ── Submit POST /returns ───────────────────────────────────────────────────

  const submitReturn = async (answersOverride?: Record<string, ReturnStepAnswer>) => {
    console.log(`${LOG} ── submitReturn() INICIADO ─────────────────`);
    if (isSubmitting) {
      console.log(`${LOG} submitReturn abortado: isSubmitting=true`);
      return;
    }
    setErrorMessage(null);

    if ((order.channel || '').toLowerCase() === 'tiendanube') {
      console.log(`${LOG} submitReturn abortado: orden Tiendanube`);
      const msg = 'Las órdenes de Tiendanube no admiten devoluciones en Dropster.';
      setErrorMessage(msg);
      enqueueSnackbar(msg, { variant: 'error' });
      return;
    }

    const effectiveAnswers = answersOverride ?? answersMap;
    const answerValues = Object.values(effectiveAnswers);

    const optionsAnswer = answerValues.find(
      (a) => a.stepType === 'options' && typeof a.selectedOption === 'string',
    );
    const chosenAll = answerValues.some(
      (a) => a.stepType === 'options' && /\btodos?\b/i.test(a.selectedOption ?? ''),
    );

    const productsFromAnswers = answerValues.flatMap((a) => a.selectedProducts ?? []);

    const finalSelected: ReturnSelectedProduct[] =
      selectedProducts.length > 0
        ? selectedProducts
        : productsFromAnswers.length > 0
          ? productsFromAnswers
          : chosenAll || isReturnIntent(effectiveAnswers)
            ? returnableItems.map(toReturnSelectedProduct)
            : [];

    console.log(`${LOG} submitReturn: productos finales=`, {
      selectedProductsState: selectedProducts.length,
      productsFromAnswers: productsFromAnswers.length,
      chosenAll,
      finalSelectedLength: finalSelected.length,
      returnableItemsLength: returnableItems.length,
    });

    if (finalSelected.length === 0) {
      console.log(`${LOG} ⚠️ submitReturn abortado: finalSelected.length === 0`);
      const msg = 'Seleccioná al menos un producto para devolver.';
      setErrorMessage(msg);
      enqueueSnackbar(msg, { variant: 'warning' });
      return;
    }

    const reason = (optionsAnswer?.selectedOption?.trim() || 'Devolución').slice(0, 200);

    const textAnswer = answerValues.find(
      (a) =>
        (a.stepType === 'long_text' || a.stepType === 'short_text') &&
        typeof a.textValue === 'string' &&
        a.textValue.trim().length > 0,
    );
    const explanation = textAnswer?.textValue?.trim() || reason;

    const returnScope: ReturnScope =
      finalSelected.length === returnableItems.length
        ? 'all_products'
        : 'partial_products';

    const orderedAnswers: ReturnStepAnswer[] = historyStack
      .map((stepId) => effectiveAnswers[stepId])
      .filter((a): a is ReturnStepAnswer => Boolean(a));

    const historySet = new Set(historyStack);
    for (const [stepId, ans] of Object.entries(effectiveAnswers)) {
      if (!historySet.has(stepId) && ans) {
        orderedAnswers.push(ans);
      }
    }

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
      images: imagePreviews.slice(0, 5).map((p) => ({
        base64: p.base64,
        mimetype: p.mimetype,
      })),
    };

    console.log(`${LOG} 🚀 POST /returns payload:`, payload);

    setIsSubmitting(true);
    try {
      const created = await returnsService.createReturn(payload);
      console.log(`${LOG} ✅ POST /returns OK:`, created);
      enqueueSnackbar('Devolución enviada con éxito.', { variant: 'success' });
      setTerminalOutcome({
        action: 'create_refund',
        message: 'Tu devolución fue registrada correctamente.',
        createdReturn: created,
        shippingDeadlineDays: form.shippingDeadlineBusinessDays,
      });
      onSuccess();
    } catch (err) {
      const msg = extractErrorMessage(err);
      console.error(`${LOG} ❌ POST /returns ERROR:`, err, msg);
      setErrorMessage(msg);
      enqueueSnackbar(msg, { variant: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Step handlers ──────────────────────────────────────────────────────────

  const handleOptionClick = (option: FlowOption) => {
    console.log(`${LOG} 🖱️ handleOptionClick`);
    console.log(`${LOG} clicked option:`, {
      id: option.id,
      label: option.label,
      terminalAction: option.terminalAction,
      nextStepId: option.nextStepId,
      visibilityCondition: option.visibilityCondition,
    });
    console.log(`${LOG} currentStep:`, {
      id: currentStep?.id,
      stepType: currentStep?.stepType,
      terminalAction: currentStep?.terminalAction,
      nextStepId: currentStep?.nextStepId,
    });

    if (!currentStep || isSubmitting) return;
    setErrorMessage(null);

    const answer: ReturnStepAnswer = {
      stepId: currentStep.id,
      prompt: currentStep.prompt,
      stepType: currentStep.stepType,
      selectedOption: option.label,
    };
    const updated = { ...answersMap, [currentStep.id]: answer };
    setAnswersMap(updated);

    const effectiveAction: FlowTerminalAction =
      option.terminalAction && option.terminalAction !== 'none'
        ? option.terminalAction
        : (currentStep.terminalAction ?? 'none');

    const nextId =
      option.nextStepId !== undefined
        ? option.nextStepId
        : (currentStep.nextStepId ?? null);

    console.log(`${LOG} effectiveAction="${effectiveAction}", nextId="${nextId}"`);

    void proceedWithAnswers(updated, effectiveAction, nextId, option.label);
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!currentStep) return;
    setErrorMessage(null);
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
    console.log(`${LOG} 🖱️ handleTextContinue`, {
      stepId: currentStep?.id,
      terminalAction: currentStep?.terminalAction,
      nextStepId: currentStep?.nextStepId,
    });
    if (!currentStep || isSubmitting) return;
    const value = answersMap[currentStep.id]?.textValue ?? '';
    if (currentStep.required && !value.trim()) {
      const msg = 'Completá este campo para continuar.';
      setErrorMessage(msg);
      enqueueSnackbar(msg, { variant: 'warning' });
      return;
    }
    setErrorMessage(null);
    void proceedWithAnswers(
      answersMap,
      currentStep.terminalAction ?? 'none',
      currentStep.nextStepId,
    );
  };

  const handleMultipleChoiceToggle = (label: string, checked: boolean) => {
    if (!currentStep || isSubmitting) return;
    setErrorMessage(null);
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
    console.log(`${LOG} 🖱️ handleMultipleChoiceContinue`, {
      stepId: currentStep?.id,
      terminalAction: currentStep?.terminalAction,
      nextStepId: currentStep?.nextStepId,
    });
    if (!currentStep || isSubmitting) return;
    const selected = answersMap[currentStep.id]?.selectedOptions ?? [];
    if (currentStep.required && selected.length === 0) {
      const msg = 'Seleccioná al menos una opción.';
      setErrorMessage(msg);
      enqueueSnackbar(msg, { variant: 'warning' });
      return;
    }
    setErrorMessage(null);
    void proceedWithAnswers(
      answersMap,
      currentStep.terminalAction ?? 'none',
      currentStep.nextStepId,
    );
  };

  const toggleProduct = (it: SelectableOrderItem) => {
    if (isSubmitting) return;
    setErrorMessage(null);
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
    console.log(`${LOG} 🖱️ handleProductSelectorContinue`, {
      stepId: currentStep?.id,
      terminalAction: currentStep?.terminalAction,
      nextStepId: currentStep?.nextStepId,
      selectedProductsCount: selectedProducts.length,
    });
    if (!currentStep || isSubmitting) return;
    const min = currentStep.productSelectorConfig?.minSelected ?? 1;
    if (selectedProducts.length < min) {
      const msg = `Seleccioná al menos ${min} producto${min > 1 ? 's' : ''}.`;
      setErrorMessage(msg);
      enqueueSnackbar(msg, { variant: 'warning' });
      return;
    }
    setErrorMessage(null);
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
      const msg = `Máximo ${maxImages} imágenes permitidas.`;
      setErrorMessage(msg);
      enqueueSnackbar(msg, { variant: 'warning' });
      return;
    }

    const toAdd = files.slice(0, remaining);
    try {
      setErrorMessage(null);
      const previews = await filesToImagePreviews(toAdd);
      setImagePreviews((prev) => [...prev, ...previews]);
    } catch {
      const msg = 'No pudimos leer las imágenes.';
      setErrorMessage(msg);
      enqueueSnackbar(msg, { variant: 'error' });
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
    console.log(`${LOG} 🖱️ handleImageContinue`, {
      stepId: currentStep?.id,
      terminalAction: currentStep?.terminalAction,
      nextStepId: currentStep?.nextStepId,
      imagePreviewsCount: imagePreviews.length,
    });
    if (!currentStep || isSubmitting) return;
    const cfg = currentStep.imageConfig;
    if (cfg?.required && imagePreviews.length < cfg.minImages) {
      const msg = `Subí al menos ${cfg.minImages} imagen${cfg.minImages > 1 ? 'es' : ''}.`;
      setErrorMessage(msg);
      enqueueSnackbar(msg, { variant: 'warning' });
      return;
    }
    setErrorMessage(null);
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
    console.log(`${LOG} 🖱️ handleInfoContinue`, {
      stepId: currentStep?.id,
      terminalAction: currentStep?.terminalAction,
      nextStepId: currentStep?.nextStepId,
    });
    if (!currentStep || isSubmitting) return;
    setErrorMessage(null);
    const answer: ReturnStepAnswer = {
      stepId: currentStep.id,
      prompt: currentStep.prompt,
      stepType: currentStep.stepType,
    };
    const updated = { ...answersMap, [currentStep.id]: answer };
    setAnswersMap(updated);
    void proceedWithAnswers(
      updated,
      currentStep.terminalAction ?? 'none',
      currentStep.nextStepId,
    );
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
                  whiteSpace: 'normal',
                  wordBreak: 'break-word',
                  height: 'auto',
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
                      minWidth: 0,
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
                        sx={{ width: 56, height: 56, flexShrink: 0 }}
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
                          sx={{ display: 'block', wordBreak: 'break-word' }}
                        >
                          {it.item.attributes.join(' / ')}
                        </Typography>
                      )}
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ mt: 0.5, flexWrap: 'wrap' }}
                      >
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

    const willSubmit =
      step.terminalAction === 'create_refund' ||
      (!step.nextStepId && isReturnIntent(answersMap));

    return (
      <Button
        variant="contained"
        onClick={onClick}
        disabled={isSubmitting}
        endIcon={
          isSubmitting ? (
            <CircularProgress size={18} color="inherit" />
          ) : (
            <SendIcon />
          )
        }
        fullWidth
      >
        {isSubmitting
          ? 'Enviando...'
          : willSubmit
            ? 'Enviar devolución'
            : 'Continuar'}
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
            <>
              <Box
                sx={{
                  bgcolor: colors.neutral[100],
                  borderRadius: 2,
                  p: 2,
                }}
              >
                <Stack spacing={1}>
                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 1,
                      minWidth: 0,
                    }}
                  >
                    <Typography variant="body2" color="text.secondary">
                      Código
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{ fontWeight: 600, minWidth: 0, wordBreak: 'break-word' }}
                    >
                      {terminalOutcome.createdReturn.requestCode}
                    </Typography>
                  </Box>
                  {terminalOutcome.shippingDeadlineDays !== undefined && (
                    <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 1,
                        minWidth: 0,
                      }}
                    >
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

              <Button
                variant="outlined"
                fullWidth
                onClick={() => {
                  onClose();
                  navigate('/dashboard/devoluciones');
                }}
              >
                Ver mis devoluciones
              </Button>
            </>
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

        {errorMessage && (
          <Alert severity="error" onClose={() => setErrorMessage(null)}>
            {errorMessage}
          </Alert>
        )}

        {renderStepBody(currentStep)}

        {renderStepFooter(currentStep)}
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
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 1,
            flexWrap: 'wrap',
          }}
        >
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