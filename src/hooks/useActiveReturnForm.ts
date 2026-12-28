import { useEffect, useState } from 'react';
import { returnFormsService } from '@/services/returnForms.service';
import type { ReturnForm } from '@/types/return.type';

interface UseActiveReturnFormOptions {
  enabled: boolean;
}

interface UseActiveReturnFormResult {
  form: ReturnForm | null;
  isLoading: boolean;
}

/**
 * Fetches GET /return-forms/active only when `enabled` is true.
 * Pass `enabled = Boolean(order && user?.role === 'DROPSHIPPER' && channel !== 'tiendanube')`
 * so Tiendanube orders and non-Dropshipper views never hit the endpoint.
 *
 * `isLoading` is kept in the return shape for backward compatibility but is
 * always `false`. Loading state is intentionally not tracked here to avoid
 * sync setState inside the effect (see react-hooks/set-state-in-effect).
 * Callers that need a loading indicator should derive it from
 * `enabled && form === null` — or add their own local flag.
 */
export function useActiveReturnForm({
  enabled,
}: UseActiveReturnFormOptions): UseActiveReturnFormResult {
  const [form, setForm] = useState<ReturnForm | null>(null);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;

    returnFormsService
      .getActiveForm()
      .then((data) => {
        if (cancelled) return;
        setForm(data);
      })
      .catch(() => {
        if (cancelled) return;
        setForm(null);
      });

    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return { form, isLoading: false };
}