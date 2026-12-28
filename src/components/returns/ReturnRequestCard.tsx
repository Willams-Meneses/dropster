import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Avatar, Box, Button, Stack, Typography } from '@mui/material';
import { colors } from '@/theme/palette';
import { StatusChip } from '@/components/ui/data-table/StatusChip';
import { RETURN_STATUS_CONFIG } from '@/config/return-status.config';
import { formatPrice } from '@/utils/format.utils';
import type { ReturnRequest } from '@/types/return.type';

interface ReturnRequestCardProps {
  returnRequest: ReturnRequest;
  onViewDetail: (ret: ReturnRequest) => void;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  return `${date.toLocaleString('es-AR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })} hs`;
}

export const ReturnRequestCard: React.FC<ReturnRequestCardProps> = ({
  returnRequest,
  onViewDetail,
}) => {
  const navigate = useNavigate();
  const primary = returnRequest.selectedProducts[0];
  const extraCount = returnRequest.selectedProducts.length - 1;

  return (
    <Box
      sx={{
        borderRadius: '12px',
        backgroundColor: colors.white,
        boxShadow: '0px 2px 12px rgba(0,0,0,0.08)',
        p: 2.5,
      }}
    >
      {/* Fila 1: fecha / código / estado */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
        <Typography variant="subtitle1">{formatDate(returnRequest.createdAt)}</Typography>
        <Box sx={{ width: '1px', height: 16, backgroundColor: colors.neutral[300] }} />
        <Typography variant="h6">{returnRequest.requestCode}</Typography>
        <Box sx={{ flex: 1 }} />
        <StatusChip config={RETURN_STATUS_CONFIG[returnRequest.status]} />
      </Box>

      {/* Fila 2: pedido / motivo / acciones */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 1.5,
          pb: 2,
          mb: 2,
          borderBottom: `1px solid ${colors.neutral[200]}`,
        }}
      >
        <Typography variant="subtitle1">
          Pedido #{returnRequest.orderNumber}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Motivo: {returnRequest.reason}
        </Typography>
        <Box sx={{ flex: 1 }} />
        <Stack direction="row" spacing={1}>
          <Button
            variant="outlined"
            size="small"
            onClick={() => onViewDetail(returnRequest)}
            sx={{ py: 0.5, px: 1.5 }}
          >
            Ver detalle
          </Button>
          <Button
            variant="outlined"
            size="small"
            onClick={() => void navigate(`/dashboard/orders/${returnRequest.orderId}`)}
            sx={{ py: 0.5, px: 1.5 }}
          >
            Ir al pedido
          </Button>
        </Stack>
      </Box>

      {/* Productos */}
      {primary && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          {primary.imageUrl ? (
            <Avatar
              src={primary.imageUrl}
              variant="rounded"
              sx={{ width: 52, height: 52 }}
            />
          ) : (
            <Avatar variant="rounded" sx={{ width: 52, height: 52, bgcolor: colors.neutral[200] }} />
          )}

          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
              {primary.productName}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
              {primary.variantLabel}
              {primary.sku ? ` · SKU: ${primary.sku}` : ''}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              x{primary.quantity} · {formatPrice(primary.unitPrice)}
            </Typography>
          </Box>

          {extraCount > 0 && (
            <Typography variant="caption" color="text.secondary">
              + {extraCount} producto{extraCount > 1 ? 's' : ''} más
            </Typography>
          )}
        </Box>
      )}
    </Box>
  );
};