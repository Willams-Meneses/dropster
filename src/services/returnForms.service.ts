import axios from 'axios';
import api from '@/lib/axios';
import type { ReturnForm } from '@/types/return.type';

export const returnFormsService = {
  /**
   * GET /return-forms/active
   * Returns the active flow for the authenticated user, or `null` cleanly when
   * the backend responds 404 or with an empty payload.
   */
  async getActiveForm(): Promise<ReturnForm | null> {
    try {
      const { data } = await api.get<ReturnForm | null>('/return-forms/active');
      if (!data || !data.id) return null;
      return data;
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 404) {
        return null;
      }
      throw err;
    }
  },
};