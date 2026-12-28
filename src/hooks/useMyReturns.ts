import { useCallback, useEffect, useState } from 'react';
import { returnsService } from '@/services/returns.service';
import type { ReturnRequest } from '@/types/return.type';

interface UseMyReturnsResult {
  returns: ReturnRequest[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useMyReturns(): UseMyReturnsResult {
  const [returns, setReturns] = useState<ReturnRequest[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState<number>(0);

  const refetch = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    returnsService
      .getMyReturns()
      .then((data) => {
        if (cancelled) return;
        setReturns(data);
      })
      .catch(() => {
        if (cancelled) return;
        setError('No pudimos cargar tus devoluciones. Intentá de nuevo.');
      })
      .finally(() => {
        if (cancelled) return;
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [tick]);

  return { returns, isLoading, error, refetch };
}