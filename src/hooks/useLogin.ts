import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import axios from 'axios';
import { loginSchema, type LoginFormValues } from '@/schemas/auth.schema';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/auth.store';

function extractMessage(raw: unknown): string | undefined {
  if (Array.isArray(raw)) {
    const joined = raw.filter((x): x is string => typeof x === 'string').join(', ');
    return joined.length > 0 ? joined : undefined;
  }
  if (typeof raw === 'string' && raw.length > 0) return raw;
  return undefined;
}

export const useLogin = () => {
  const [serverError, setServerError] = useState<string | null>(null);
  const setUser = useAuthStore((s) => s.setUser);
  const navigate = useNavigate();

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onChange',
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    try {
      const data = await authService.login(values);
      localStorage.setItem('access_token', data.accessToken);

      const accountStatus = data.user.accountStatus ?? 'active';
      setUser({
        id: data.user.id,
        email: data.user.email,
        firstName: data.user.firstName,
        lastName: data.user.lastName,
        role: data.user.role,
        mercadopagoId: null,
        cbu: null,
        accountStatus,
        isActive: accountStatus === 'active',
        createdAt: '',
        updatedAt: '',
      });
      void navigate('/dashboard');
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const status = err.response?.status;
        if (status === 401 || status === 403) {
          const message = extractMessage(err.response?.data?.message);
          const fallback =
            status === 401
              ? 'Email o contraseña incorrectos'
              : 'Tu cuenta no se encuentra activa. Contactá a soporte.';
          setServerError(message ?? fallback);
        } else {
          setServerError('Ocurrió un error, intentá de nuevo');
        }
      } else {
        setServerError('Ocurrió un error, intentá de nuevo');
      }
    }
  });

  return {
    form,
    onSubmit,
    serverError,
    setServerError,
    isSubmitting: form.formState.isSubmitting,
  };
};