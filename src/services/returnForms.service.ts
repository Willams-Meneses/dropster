import axios from 'axios';
import api from '@/lib/axios';
import type { ReturnForm } from '@/types/return.type';

export const returnFormsService = {
  /**
   * GET /return-forms/active
   * Devuelve el flujo activo para el usuario autenticado, o `null` si responde 404 / vacío.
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