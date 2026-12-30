import React from 'react';
import { Box, Typography, Divider } from '@mui/material';
import type { Order } from '@/types/order.type';
import { formatPrice } from '@/utils/formatPrice';
import { formatDate } from '@/utils/formatDate';

interface SidebarRowProps {
  label: string;
  value: React.ReactNode;
}

const SidebarRow: React.FC<SidebarRowProps> = ({ label, value }) => (
  <Box
    sx={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: 2,
      py: 0.75,
      minWidth: 0,
    }}
  >
    <Typography
      variant="body1"
      sx={{ color: 'text.secondary', flexShrink: 0 }}
    >
      {label}
    </Typography>
    <Box
      sx={{
        textAlign: 'right',
        minWidth: 0,
        wordBreak: 'break-word',
      }}
    >
      {value}
    </Box>
  </Box>
);

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Typography variant="h3" sx={{ mb: { xs: 1.5, md: 2 } }}>
    {children}
  </Typography>
);

interface OrderDetailSidebarProps {
  order: Order;
}

export const OrderDetailSidebar: React.FC<OrderDetailSidebarProps> = ({ order }) => {
  const totalItems = order.subOrders.reduce(
    (acc, sub) => acc + sub.items.reduce((a, i) => a + i.quantity, 0),
    0,
  );

  const totalShipping = order.subOrders.reduce(
    (acc, sub) => acc + Number(sub.shippingCost),
    0,
  );

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: { xs: 2.5, md: 4 },
        minWidth: 0,
      }}
    >
      {/* Detalles del pedido */}
      <Box sx={{ minWidth: 0 }}>
        <SectionTitle>Detalles del pedido</SectionTitle>
        <SidebarRow
          label="Número de pedido:"
          value={
            <Typography variant="body1" sx={{ fontWeight: 600 }}>
              #{order.orderNumber}
            </Typography>
          }
        />
        <SidebarRow
          label="Fecha de pedido:"
          value={
            <Typography variant="body1">{formatDate(order.createdAt)}</Typography>
          }
        />
        <SidebarRow
          label="Tienda:"
          value={
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 1,
                minWidth: 0,
              }}
            >
              {order.storeLogoUrl && (
                <Box
                  component="img"
                  src={order.storeLogoUrl}
                  sx={{
                    width: 20,
                    height: 20,
                    borderRadius: '50%',
                    flexShrink: 0,
                  }}
                />
              )}
              <Typography
                variant="body1"
                sx={{ fontWeight: 600, wordBreak: 'break-word', minWidth: 0 }}
              >
                {order.storeName}
              </Typography>
            </Box>
          }
        />
      </Box>

      <Divider />

      {/* Entrega */}
      <Box sx={{ minWidth: 0 }}>
        <SectionTitle>Entrega</SectionTitle>
        <Typography variant="h5" sx={{ mb: 1 }}>
          Dirección de entrega
        </Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.25, minWidth: 0 }}>
          <Typography variant="body1" sx={{ fontWeight: 600, wordBreak: 'break-word' }}>
            {order.customerName}
          </Typography>
          {order.customerAddress && (
            <Typography variant="body1" sx={{ wordBreak: 'break-word' }}>
              {order.customerAddress}
            </Typography>
          )}
          {(order.customerCp || order.customerLocalidad || order.customerProvincia) && (
            <Typography variant="body1" sx={{ wordBreak: 'break-word' }}>
              {[order.customerCp, order.customerLocalidad, order.customerProvincia]
                .filter(Boolean)
                .join(' ')}
            </Typography>
          )}
          {order.customerEmail && (
            <Typography variant="body1" sx={{ wordBreak: 'break-word' }}>
              {order.customerEmail}
            </Typography>
          )}
        </Box>
      </Box>

      <Divider />

      {/* Método de pago — placeholder hasta tener datos reales */}
      <Box sx={{ minWidth: 0 }}>
        <SectionTitle>Método de Pago</SectionTitle>
        <Typography variant="body1">Mercado Pago</Typography>
      </Box>

      <Divider />

      {/* Totales */}
      <Box sx={{ minWidth: 0 }}>
        <SectionTitle>Totales</SectionTitle>
        <SidebarRow
          label={`${totalItems} artículo${totalItems !== 1 ? 's' : ''}`}
          value={<Typography variant="body1">{formatPrice(order.total)}</Typography>}
        />
        <SidebarRow
          label="Envío"
          value={<Typography variant="body1">{formatPrice(totalShipping)}</Typography>}
        />
        <SidebarRow
          label="Descuento total"
          value={<Typography variant="body1">{formatPrice(0)}</Typography>}
        />
        <Divider sx={{ my: 1 }} />
        <SidebarRow
          label="Total"
          value={<Typography variant="h5">{formatPrice(order.total)}</Typography>}
        />
      </Box>
    </Box>
  );
};