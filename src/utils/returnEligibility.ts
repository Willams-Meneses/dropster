import type { Role } from '@/types/auth.types';
import type { ApiSubOrderStatus, Order, OrderItem } from '@/types/order.type';
import type {
  FlowOption,
  FlowVisibilityCondition,
  ReturnForm,
  ReturnFormStep,
} from '@/types/return.type';

// ─── Selectable items ────────────────────────────────────────────────────────

export interface SelectableOrderItem {
  subOrderId: string;
  subOrderStatus: ApiSubOrderStatus;
  item: OrderItem;
  /** 0-based position of the item within the full order items list. */
  originalIndex: number;
}

const NON_RETURNABLE_SUB_STATUSES: ReadonlyArray<ApiSubOrderStatus> = [
  'return_requested',
  'returned',
  'cancelled',
];

export function getReturnableOrderItems(order: Order): SelectableOrderItem[] {
  const result: SelectableOrderItem[] = [];
  let index = 0;

  for (const subOrder of order.subOrders) {
    const returnable = !NON_RETURNABLE_SUB_STATUSES.includes(subOrder.rawStatus);
    for (const item of subOrder.items) {
      if (returnable) {
        result.push({
          subOrderId: subOrder.id,
          subOrderStatus: subOrder.rawStatus,
          item,
          originalIndex: index,
        });
      }
      index += 1;
    }
  }

  return result;
}

// ─── Support context ─────────────────────────────────────────────────────────

export interface OrderSupportContext {
  isDropshipper: boolean;
  isInternalOrder: boolean;
  isCancelledOrder: boolean;
  isPendingPayment: boolean;
  isNotDelivered: boolean;
  isDeliveredOrder: boolean;
  wasDispatched: boolean;
  hasPrintedLabel: boolean;
  hasReturnableItems: boolean;
  daysSinceDelivery: number | null;
  returnWindowDays: number;
  isWithinReturnWindow: boolean;
  isAfterWarrantyWindow: boolean;
}

const DISPATCHED_SUB_STATUSES: ReadonlyArray<ApiSubOrderStatus> = [
  'shipped',
  'delivered',
  'return_requested',
  'returned',
];

const MS_PER_DAY = 86_400_000;
const DEFAULT_RETURN_WINDOW_DAYS = 10;

export function buildOrderSupportContext(
  order: Order,
  userRole: Role | null | undefined,
  activeForm: ReturnForm | null,
): OrderSupportContext {
  const isDropshipper = userRole === 'DROPSHIPPER';
  const isInternalOrder = (order.channel || '').toLowerCase() !== 'tiendanube';
  const isCancelledOrder = order.status === 'cancelled';
  const isPendingPayment = order.status === 'pending_payment';
  const isNotDelivered = order.status === 'not_delivered';
  const isDeliveredOrder = order.status === 'delivered';

  const wasDispatched = order.subOrders.some((s) =>
    DISPATCHED_SUB_STATUSES.includes(s.rawStatus),
  );
  const hasPrintedLabel = order.subOrders.some((s) => Boolean(s.tracking));

  const hasReturnableItems = getReturnableOrderItems(order).length > 0;

  let daysSinceDelivery: number | null = null;
  if (isDeliveredOrder) {
    const iso = order.deliveredAt ?? order.updatedAt ?? order.createdAt;
    const deliveredMs = new Date(iso).getTime();
    if (!Number.isNaN(deliveredMs)) {
      daysSinceDelivery = Math.max(
        0,
        Math.floor((Date.now() - deliveredMs) / MS_PER_DAY),
      );
    }
  }

  const returnWindowDays = activeForm?.returnWindowDays ?? DEFAULT_RETURN_WINDOW_DAYS;

  const isWithinReturnWindow =
    isDeliveredOrder &&
    daysSinceDelivery !== null &&
    daysSinceDelivery <= returnWindowDays &&
    hasReturnableItems;

  const isAfterWarrantyWindow =
    isDeliveredOrder &&
    daysSinceDelivery !== null &&
    daysSinceDelivery > returnWindowDays;

  return {
    isDropshipper,
    isInternalOrder,
    isCancelledOrder,
    isPendingPayment,
    isNotDelivered,
    isDeliveredOrder,
    wasDispatched,
    hasPrintedLabel,
    hasReturnableItems,
    daysSinceDelivery,
    returnWindowDays,
    isWithinReturnWindow,
    isAfterWarrantyWindow,
  };
}

// ─── Condition evaluation ────────────────────────────────────────────────────

export function isVisibilityConditionMet(
  condition: FlowVisibilityCondition | undefined,
  ctx: OrderSupportContext,
): boolean {
  if (!condition || condition === 'always') return true;

  switch (condition) {
    case 'before_dispatch_no_label':
      return (
        !ctx.isCancelledOrder &&
        !ctx.isPendingPayment &&
        !ctx.isDeliveredOrder &&
        !ctx.hasPrintedLabel &&
        !ctx.wasDispatched
      );

    case 'before_dispatch':
      return (
        !ctx.isCancelledOrder &&
        !ctx.isPendingPayment &&
        !ctx.isDeliveredOrder &&
        !ctx.wasDispatched
      );

    case 'within_return_window':
      return ctx.isWithinReturnWindow;

    case 'after_return_window':
      return ctx.isAfterWarrantyWindow;

    default:
      return false;
  }
}

// ─── Step resolution ─────────────────────────────────────────────────────────

export function getInitialStep(
  form: ReturnForm,
  ctx: OrderSupportContext,
): ReturnFormStep | undefined {
  const candidates = form.steps.filter(
    (s) => s.enabled && isVisibilityConditionMet(s.visibilityCondition, ctx),
  );
  if (candidates.length === 0) return undefined;

  if (form.initialStepId) {
    const preferred = candidates.find((s) => s.id === form.initialStepId);
    if (preferred) return preferred;
  }

  return [...candidates].sort((a, b) => a.order - b.order)[0];
}

export function getVisibleOptionsForStep(
  step: ReturnFormStep,
  ctx: OrderSupportContext,
): FlowOption[] {
  return (step.options ?? []).filter((opt) =>
    isVisibilityConditionMet(opt.visibilityCondition, ctx),
  );
}

// ─── FAB gate ────────────────────────────────────────────────────────────────

/**
 * Decides whether the floating support/return button should render for a given
 * order. Every rule must pass; any failure returns `false`.
 *
 * 1. Must be a DROPSHIPPER.
 * 2. Must be an internal platform order (never Tiendanube).
 * 3. An active form must be loaded and `isActive`.
 * 4. Order status cannot be cancelled / pending_payment / not_delivered.
 * 5. If delivered, the return window must still be open (and there must be
 *    returnable items left).
 * 6. The flow must resolve to an initial step, and — for option-style steps —
 *    at least one visible option.
 */
export function shouldShowSupportFab(
  order: Order,
  userRole: Role | null | undefined,
  activeForm: ReturnForm | null,
): boolean {
  const ctx = buildOrderSupportContext(order, userRole, activeForm);

  if (!ctx.isDropshipper) return false;
  if (!ctx.isInternalOrder) return false;
  if (ctx.isCancelledOrder || ctx.isPendingPayment || ctx.isNotDelivered) return false;

  if (order.status === 'delivered' && !ctx.isWithinReturnWindow) return false;

  if (!activeForm || !activeForm.isActive) return false;

  const initialStep = getInitialStep(activeForm, ctx);
  if (!initialStep) return false;

  if (
    initialStep.stepType === 'options' ||
    initialStep.stepType === 'multiple_choice'
  ) {
    if (getVisibleOptionsForStep(initialStep, ctx).length === 0) return false;
  }

  return true;
}