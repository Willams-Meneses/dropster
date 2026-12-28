// ─── Flow engine ─────────────────────────────────────────────────────────────

export type FlowVisibilityCondition =
  | 'always'
  | 'before_dispatch_no_label'
  | 'before_dispatch'
  | 'within_return_window'
  | 'after_return_window';

export type FlowTerminalAction =
  | 'none'
  | 'create_refund'
  | 'cancel_order'
  | 'submit_shipping_fix'
  | 'submit_problem'
  | 'go_home'
  | 'redirect_returns'
  | 'redirect_products';

export type FlowStepType =
  | 'options'
  | 'short_text'
  | 'long_text'
  | 'multiple_choice'
  | 'product_selector'
  | 'image_upload'
  | 'info_message';

export interface FlowOption {
  id: string;
  label: string;
  visibilityCondition?: FlowVisibilityCondition;
  nextStepId: string | null;
  terminalAction: FlowTerminalAction;
}

export interface FlowImageConfig {
  required: boolean;
  minImages: number;
  maxImages: number;
}

export interface FlowProductSelectorConfig {
  minSelected: number;
  allowSelectAll: boolean;
}

export interface ReturnFormStep {
  id: string;
  order: number;
  stepType: FlowStepType;
  prompt: string;
  required: boolean;
  enabled: boolean;
  visibilityCondition: FlowVisibilityCondition;
  placeholder?: string;
  options?: FlowOption[];
  imageConfig?: FlowImageConfig;
  productSelectorConfig?: FlowProductSelectorConfig;
  nextStepId?: string | null;
  terminalAction?: FlowTerminalAction;
}

export interface ReturnForm {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  targetRole: 'DROPSHIPPER' | 'PROVIDER' | 'ALL';
  returnWindowDays: number;
  shippingDeadlineBusinessDays: number;
  initialStepId: string | null;
  steps: ReturnFormStep[];
}

// ─── Return request ──────────────────────────────────────────────────────────

export type ReturnRequestStatus =
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'returned';

export type ReturnScope = 'all_products' | 'partial_products';

export interface ReturnSelectedProduct {
  productId: string;
  variantId: string;
  originalIndex: number;
  productName: string;
  variantLabel: string;
  sku: string | null;
  quantity: number;
  unitPrice: number;
  imageUrl?: string;
}

export interface ReturnStepAnswer {
  stepId: string;
  prompt: string;
  stepType: FlowStepType;
  selectedOption?: string;
  selectedOptions?: string[];
  textValue?: string;
  selectedProducts?: ReturnSelectedProduct[];
  imageUrls?: string[];
}

export interface ReturnReviewInfo {
  reviewerName: string;
  reviewedAt: string;
  rejectionReason?: string;
  note?: string;
}

export interface ReturnRequest {
  id: string;
  requestCode: string;
  orderId: string;
  orderNumber: string;
  orderDeliveredAt: string;
  daysSinceDeliveryAtRequest: number;
  userId: string;
  flowId: string | null;
  flowName: string;
  returnScope: ReturnScope;
  reason: string;
  selectedProducts: ReturnSelectedProduct[];
  explanation: string;
  answers: ReturnStepAnswer[];
  images: { url: string; publicId: string }[];
  status: ReturnRequestStatus;
  createdAt: string;
  updatedAt: string;
  review?: ReturnReviewInfo;
}

// ─── Create payload (POST /returns) ──────────────────────────────────────────

/**
 * Matches backend `SelectedProductInputDto`.
 * `originalIndex` is a frontend-only tracking field — it is stripped in
 * `returns.service.ts` before the request is sent.
 */
export interface CreateReturnProductPayload {
  variantId: string;
  productId?: string;
  quantity?: number;
  /** Frontend-only: posición original del item en la orden. NO se envía al backend. */
  originalIndex: number;
}

/** Matches backend `ReturnImageDto`. */
export interface CreateReturnImagePayload {
  base64: string;
  mimetype: string;
}

export interface CreateReturnPayload {
  orderId: string;
  flowId?: string;
  returnScope: ReturnScope;
  reason: string;
  explanation: string;
  selectedProducts: CreateReturnProductPayload[];
  answers: ReturnStepAnswer[];
  images: CreateReturnImagePayload[];
}