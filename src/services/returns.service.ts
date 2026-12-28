import api from '@/lib/axios';
import type { CreateReturnPayload, ReturnRequest } from '@/types/return.type';

interface BackendSelectedProduct {
  variantId: string;
  productId?: string;
  quantity?: number;
}

interface BackendReturnImage {
  base64: string;
  mimetype: string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const returnsService = {
  /**
   * POST /returns
   * Construye un body estrictamente alineado a CreateReturnDto
   * (NestJS ValidationPipe con forbidNonWhitelisted: true).
   */
  async createReturn(payload: CreateReturnPayload): Promise<ReturnRequest> {
    const normalizedSelected: BackendSelectedProduct[] = payload.selectedProducts.map((p) => {
      const out: BackendSelectedProduct = { variantId: p.variantId };
      if (typeof p.productId === 'string' && p.productId.trim().length > 0) {
        out.productId = p.productId;
      }
      if (
        typeof p.quantity === 'number' &&
        Number.isInteger(p.quantity) &&
        p.quantity >= 1
      ) {
        out.quantity = p.quantity;
      }
      return out;
    });

    const reason = (payload.reason ?? '').trim().slice(0, 200) || 'Devolución';
    const explanation = (payload.explanation ?? '').trim() || reason;

    const body: Record<string, unknown> = {
      orderId: payload.orderId,
      returnScope: payload.returnScope,
      reason,
      explanation,
      selectedProducts: normalizedSelected,
    };

    if (typeof payload.flowId === 'string' && UUID_REGEX.test(payload.flowId)) {
      body.flowId = payload.flowId;
    }

    if (Array.isArray(payload.answers) && payload.answers.length > 0) {
      body.answers = payload.answers;
    }

    if (Array.isArray(payload.images) && payload.images.length > 0) {
      const validImages: BackendReturnImage[] = payload.images
        .filter((img) => Boolean(img.base64) && Boolean(img.mimetype))
        .slice(0, 5)
        .map((img) => ({ base64: img.base64, mimetype: img.mimetype }));
      if (validImages.length > 0) {
        body.images = validImages;
      }
    }

    const { data } = await api.post<ReturnRequest>('/returns', body);
    return data;
  },

  /**
   * GET /returns/my-returns
   * Normaliza tanto respuesta en array plano como `{ data: [...] }`.
   */
  async getMyReturns(): Promise<ReturnRequest[]> {
    const { data } = await api.get<ReturnRequest[] | { data: ReturnRequest[] }>(
      '/returns/my-returns',
    );
    if (Array.isArray(data)) return data;
    return data?.data ?? [];
  },
};