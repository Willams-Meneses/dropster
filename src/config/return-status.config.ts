import { colors } from '@/theme/palette';
import type { StatusChipConfig } from '@/components/ui/data-table/StatusChip';
import type { ReturnRequestStatus } from '@/types/return.type';

export const RETURN_STATUS_CONFIG: Record<ReturnRequestStatus, StatusChipConfig> = {
  submitted: {
    label: 'Enviada',
    backgroundColor: colors.blue.light,
    textColor: colors.white,
  },
  under_review: {
    label: 'En revisión',
    backgroundColor: colors.status.warning,
    textColor: colors.white,
  },
  approved: {
    label: 'Aprobada',
    backgroundColor: colors.green.main,
    textColor: colors.white,
  },
  rejected: {
    label: 'Rechazada',
    backgroundColor: colors.status.error,
    textColor: colors.white,
  },
  returned: {
    label: 'Devuelto',
    backgroundColor: colors.neutral[500],
    textColor: colors.white,
  },
};