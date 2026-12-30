import React from 'react';
import { Box, Typography, IconButton } from '@mui/material';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import { colors } from '@/theme/palette';
import { SHIPMENT_STATUS_CONFIG } from '@/config/order-status.config';
import type { SubOrder } from '@/types/order.type';
import { ChipCustom } from '../ui/ChipCustom';

interface ProviderShipmentBoxProps {
  subOrder: SubOrder;
  isTiendanube?: boolean;
}

const PLACEHOLDER_IMG = 'https://via.placeholder.com/56x56.png?text=Prod';

export const ProviderShipmentBox: React.FC<ProviderShipmentBoxProps> = ({
  subOrder,
  isTiendanube,
}) => {
  const shipmentConfig = SHIPMENT_STATUS_CONFIG[subOrder.shipmentStatus];

  return (
    <Box
      sx={{
        border: `1px solid ${colors.neutral[300]}`,
        borderRadius: '12px',
        overflow: 'hidden',
        minWidth: 0,
      }}
    >
      {/* Solo mostramos el header si NO es de Tiendanube */}
      {!isTiendanube && (
        <Box
          sx={{
            display: 'flex',
            alignItems: { xs: 'flex-start', sm: 'center' },
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: { xs: 0.75, sm: 1.5 },
            px: { xs: 1.5, sm: 2 },
            py: 1.5,
            borderBottom: `1px solid ${colors.neutral[300]}`,
            minWidth: 0,
          }}
        >
          <Typography
            variant="subtitle1"
            noWrap
            sx={{ minWidth: 0, maxWidth: '100%', flexShrink: 0 }}
          >
            Proveedor #{subOrder.providerId}
          </Typography>

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: { xs: 1, sm: 1.5 },
              flexWrap: 'wrap',
              minWidth: 0,
            }}
          >
            <Typography variant="body1" sx={{ minWidth: 0 }}>
              Costo de envío: $ {Number(subOrder.shippingCost).toLocaleString('es-AR')}
            </Typography>
            <Box
              sx={{
                display: { xs: 'none', sm: 'block' },
                width: '1px',
                height: 16,
                backgroundColor: colors.neutral[300],
                flexShrink: 0,
              }}
            />
            <ChipCustom
              label={shipmentConfig.label}
              backgroundColor={shipmentConfig.backgroundColor}
              textColor={shipmentConfig.textColor}
              size="medium"
            />
            <IconButton size="small" disabled sx={{ flexShrink: 0 }}>
              <LocalShippingOutlinedIcon fontSize="small" />
            </IconButton>
          </Box>
        </Box>
      )}

      {/* Items (siempre se muestran) */}
      <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {subOrder.items.map((item, idx) => {
          const productosTotal = (
            Number(item.unitPrice) * item.quantity
          ).toLocaleString('es-AR', { minimumFractionDigits: 2 });

          return (
            <Box
              key={item.id}
              sx={{
                display: 'flex',
                alignItems: { xs: 'flex-start', md: 'center' },
                gap: { xs: 1.5, md: 2 },
                px: { xs: 1.5, sm: 2 },
                py: 1.5,
                borderBottom:
                  idx < subOrder.items.length - 1
                    ? `1px solid ${colors.neutral[300]}`
                    : 'none',
                flexWrap: { xs: 'wrap', md: 'nowrap' },
                minWidth: 0,
              }}
            >
              <Box
                component="img"
                src={item.imageUrl || PLACEHOLDER_IMG}
                alt={item.name}
                sx={{
                  width: 56,
                  height: 56,
                  borderRadius: 1,
                  objectFit: 'cover',
                  flexShrink: 0,
                }}
              />

              <Box sx={{ flex: '1 1 0', minWidth: 0 }}>
                <Typography
                  variant="h6"
                  noWrap
                  sx={{ color: colors.brand.orange, minWidth: 0 }}
                >
                  {item.name}
                </Typography>
                {!!item.attributes?.length && (
                  <Typography variant="caption" component="div" noWrap>
                    {`Cantidad: ${item.quantity}, ${item.attributes.join(', ')}`}
                  </Typography>
                )}

                {/* Mobile-only meta: SKU + Productos debajo del nombre */}
                <Box
                  sx={{
                    display: { xs: 'flex', md: 'none' },
                    flexDirection: 'column',
                    gap: 0.25,
                    mt: 0.5,
                    minWidth: 0,
                  }}
                >
                  <Typography variant="caption" component="div">
                    SKU: {item.sku ?? '-'}
                  </Typography>
                  <Typography
                    variant="body1"
                    sx={{ fontWeight: 600, fontSize: '13px' }}
                  >
                    Productos: $ {productosTotal}
                  </Typography>
                </Box>
              </Box>

              {/* Desktop-only: columna SKU */}
              <Box
                sx={{
                  display: { xs: 'none', md: 'block' },
                  flex: '0 0 auto',
                  px: 2,
                  borderLeft: `1px solid ${colors.neutral[300]}`,
                }}
              >
                <Typography variant="caption" component="div">
                  SKU: {item.sku ?? '-'}
                </Typography>
              </Box>

              {/* Desktop-only: columna Productos */}
              <Box
                sx={{
                  display: { xs: 'none', md: 'block' },
                  flex: '0 0 auto',
                  px: 2,
                  borderLeft: `1px solid ${colors.neutral[300]}`,
                }}
              >
                <Typography
                  variant="body1"
                  sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}
                >
                  Productos: $ {productosTotal}
                </Typography>
              </Box>

              <IconButton
                size="small"
                sx={{ flexShrink: 0 }}
                aria-label="Más opciones del producto"
              >
                <MoreHorizIcon fontSize="small" />
              </IconButton>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
};