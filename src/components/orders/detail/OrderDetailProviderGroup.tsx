import React from 'react';
import { Box, Typography, Divider } from '@mui/material';
import { ChipCustom } from '@/components/ui/ChipCustom';
import { SHIPMENT_STATUS_CONFIG } from '@/config/order-status.config';
import type { SubOrder } from '@/types/order.type';
import { DetailItemRow } from '@/components/ui/detail/DetailItemRow';
import { formatPrice } from '@/utils/formatPrice';

interface OrderDetailProviderGroupProps {
  subOrder: SubOrder;
  isTiendanube?: boolean;
}

export const OrderDetailProviderGroup: React.FC<OrderDetailProviderGroupProps> = ({
  subOrder,
  isTiendanube,
}) => {
  const shipmentConfig = SHIPMENT_STATUS_CONFIG[subOrder.shipmentStatus];

  return (
    <Box
      sx={{
        bgcolor: 'background.paper',
        borderRadius: { xs: 2, sm: 3 },
        boxShadow: '0px 2px 12px rgba(0,0,0,0.08)',
        overflow: 'hidden',
        minWidth: 0,
      }}
    >
      {!isTiendanube && (
        <>
          <Box sx={{ px: { xs: 2, sm: 3 }, pt: { xs: 2, sm: 2.5 }, pb: 1, minWidth: 0 }}>
            <Typography
              variant="h5"
              noWrap
              sx={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}
            >
              Proveedor #{subOrder.providerId ? subOrder.providerId.slice(0, 10) : '-'}
            </Typography>
          </Box>

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 1,
              px: { xs: 2, sm: 3 },
              pb: { xs: 1.5, sm: 2 },
              minWidth: 0,
            }}
          >
            <Typography
              variant="body1"
              sx={{ color: 'text.secondary', minWidth: 0, wordBreak: 'break-word' }}
            >
              Costo de envío: {formatPrice(subOrder.shippingCost)}
            </Typography>
            <ChipCustom
              label={shipmentConfig.label}
              backgroundColor={shipmentConfig.backgroundColor}
              textColor={shipmentConfig.textColor}
              size="medium"
            />
          </Box>

          <Divider />
        </>
      )}

      {subOrder.items.map((item, idx) => (
        <Box key={item.id} sx={{ minWidth: 0 }}>
          <DetailItemRow item={item} isLast={idx === subOrder.items.length - 1} />
        </Box>
      ))}
    </Box>
  );
};