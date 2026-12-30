import React from 'react';
import { Box, Typography, IconButton, Button } from '@mui/material';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import { colors } from '@/theme/palette';
import { StatusChip } from '@/components/ui/data-table/StatusChip';
import { ORDER_STATUS_CONFIG } from '@/config/order-status.config';
import { ProviderShipmentBox } from './ProviderShipmentBox';
import type { Order } from '@/types/order.type';

interface OrderCardProps {
  order: Order;
  onPay?: (id: string) => void;
  onView?: (id: string) => void;
  onMenuClick?: (id: string) => void;
  isPaying?: boolean;
}

export const OrderCard: React.FC<OrderCardProps> = ({
  order,
  onPay,
  onView,
  onMenuClick,
  isPaying,
}) => {
  const formattedDate = new Date(order.createdAt).toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

  const statusChip = (() => {
    if (order.channel === 'tiendanube' && order.status === 'paid') {
      return (
        <StatusChip
          config={{
            label: 'Vendido en Tiendanube',
            backgroundColor: colors.green.main,
            textColor: colors.white,
          }}
        />
      );
    }
    return <StatusChip config={ORDER_STATUS_CONFIG[order.status]} />;
  })();

  return (
    <Box
      sx={{
        borderRadius: '12px',
        backgroundColor: colors.white,
        boxShadow: '0px 2px 12px rgba(0,0,0,0.08)',
        p: { xs: 2, md: 2.5 },
        minWidth: 0,
      }}
    >
      {/* Fila 1: fecha / cliente / total / menú */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: { xs: 1, md: 1.5 },
          mb: 1.5,
          minWidth: 0,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: { xs: 1, md: 1.5 },
            flex: 1,
            minWidth: 0,
          }}
        >
          <Typography variant="subtitle1" sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
            {formattedDate} hs
          </Typography>
          <Box
            sx={{
              width: '1px',
              height: 16,
              backgroundColor: colors.neutral[300],
              flexShrink: 0,
            }}
          />
          <Typography variant="h6" noWrap sx={{ minWidth: 0 }}>
            {order.storeName}
          </Typography>
        </Box>

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            ml: 'auto',
            flexShrink: 0,
          }}
        >
          <Typography variant="h6" noWrap>
            Total: $ {Number(order.total).toLocaleString('es-AR', { minimumFractionDigits: 2 })}
          </Typography>
          <IconButton
            size="small"
            onClick={() => onMenuClick?.(order.id)}
            aria-label="Más opciones del pedido"
          >
            <MoreHorizIcon fontSize="small" />
          </IconButton>
        </Box>
      </Box>

      {/* Fila 2: número de pedido / estado / acciones */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: { xs: 1, md: 1.5 },
          pb: 2,
          mb: 2,
          minWidth: 0,
        }}
      >
        <Typography variant="subtitle1" sx={{ minWidth: 0, wordBreak: 'break-word' }}>
          Número de pedido: #{order.orderNumber}
        </Typography>

        {statusChip}

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            ml: 'auto',
            flexWrap: 'wrap',
            flexShrink: 0,
          }}
        >
          <Button
            variant="outlined"
            size="small"
            onClick={() => onView?.(order.id)}
            sx={{ py: { xs: 1, md: 0.5 }, px: 1.5, minHeight: 36 }}
          >
            Ver pedido
          </Button>
          {order.status === 'pending_payment' && (
            <Button
              variant="contained"
              size="small"
              onClick={() => onPay?.(order.id)}
              loading={isPaying}
              disabled={isPaying}
              sx={{ py: { xs: 1, md: 0.5 }, px: 1.5, minHeight: 36, minWidth: 88 }}
            >
              Pagar
            </Button>
          )}
        </Box>
      </Box>

      {/* Sub-órdenes por proveedor */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, minWidth: 0 }}>
        {order.subOrders.map((subOrder) => (
          <ProviderShipmentBox
            key={subOrder.id}
            subOrder={subOrder}
            isTiendanube={order.channel === 'tiendanube'}
          />
        ))}
      </Box>
    </Box>
  );
};