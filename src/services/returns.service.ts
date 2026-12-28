import api from '@/lib/axios';
import type { CreateReturnPayload, ReturnRequest } from '@/types/return.type';

interface BackendSelectedProduct {
  variantId: string;
  productId?: string;
  quantity?: number;
}

export const returnsService = {
  /**
   * POST /returns
   * Strips frontend-only fields (`originalIndex`) before sending so the request
   * matches `SelectedProductInputDto` on the backend.
   */
  async createReturn(payload: CreateReturnPayload): Promise<ReturnRequest> {
    const { selectedProducts, ...rest } = payload;

    const normalizedSelected: BackendSelectedProduct[] = selectedProducts.map((p) => {
      const out: BackendSelectedProduct = { variantId: p.variantId };
      if (p.productId !== undefined) out.productId = p.productId;
      if (p.quantity !== undefined) out.quantity = p.quantity;
      return out;
    });

    const body: Record<string, unknown> = {
      ...rest,
      selectedProducts: normalizedSelected,
    };

    const { data } = await api.post<ReturnRequest>('/returns', body);
    return data;
  },

  /**
   * GET /returns/my-returns
   * Normalizes both plain-array and `{ data }` response shapes.
   */
  async getMyReturns(): Promise<ReturnRequest[]> {
    const { data } = await api.get<ReturnRequest[] | { data: ReturnRequest[] }>(
      '/returns/my-returns',
    );
    if (Array.isArray(data)) return data;
    return data?.data ?? [];
  },
};