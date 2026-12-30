import React from 'react';
import { Box, Typography } from '@mui/material';
import type { SubOrder } from '@/types/order.type';
import { OrderDetailProviderGroup } from './OrderDetailProviderGroup';

interface OrderDetailProductsProps {
  subOrders: SubOrder[];
  isTiendanube?: boolean;
}

export const OrderDetailProducts: React.FC<OrderDetailProductsProps> = ({
  subOrders,
  isTiendanube,
}) => (
  <Box sx={{ mt: { xs: 2, md: 3 }, minWidth: 0 }}>
    <Typography variant="h2" sx={{ mb: { xs: 1.5, md: 2 } }}>
      Productos
    </Typography>
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: { xs: 1.5, md: 2 },
        minWidth: 0,
      }}
    >
      {subOrders.map((sub) => (
        <Box key={sub.id} sx={{ minWidth: 0 }}>
          <OrderDetailProviderGroup subOrder={sub} isTiendanube={isTiendanube} />
        </Box>
      ))}
    </Box>
  </Box>
);