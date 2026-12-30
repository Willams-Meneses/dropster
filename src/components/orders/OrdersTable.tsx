import React from 'react';
import { Box } from '@mui/material';
import { OrderCard } from './OrderCard';
import type { Order } from '@/types/order.type';

interface OrdersTableProps {
  rows: Order[];
  onPay?: (id: string) => void;
  onView?: (id: string) => void;
  onMenuClick?: (id: string) => void;
  payingOrderId?: string | null;
}

export const OrdersTable: React.FC<OrdersTableProps> = ({
  rows,
  onPay,
  onView,
  onMenuClick,
  payingOrderId,
}) => (
  <Box
    sx={{
      display: 'flex',
      flexDirection: 'column',
      gap: { xs: 1.25, md: 1.5 },
      minWidth: 0,
    }}
  >
    {rows.map((order) => (
      <Box key={order.id} sx={{ minWidth: 0 }}>
        <OrderCard
          order={order}
          onPay={onPay}
          onView={onView}
          onMenuClick={onMenuClick}
          isPaying={payingOrderId === order.id}
        />
      </Box>
    ))}
  </Box>
);