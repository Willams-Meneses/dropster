import React from 'react';
import { Box, Typography } from '@mui/material';
import { colors } from '@/theme/palette';
import type { Sale } from '@/types/sale.type';

interface SaleItemsBoxProps {
  sale: Sale;
}

const PLACEHOLDER_IMG = 'https://via.placeholder.com/56x56.png?text=Prod';

export const SaleItemsBox: React.FC<SaleItemsBoxProps> = ({ sale }) => {
  return (
    <Box
      sx={{
        border: `1px solid ${colors.neutral[300]}`,
        borderRadius: '12px',
        overflow: 'hidden',
        minWidth: 0,
      }}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {sale.items.map((item, idx) => {
          const productosTotal = (Number(item.unitPrice) * item.quantity).toLocaleString(
            'es-AR',
            { minimumFractionDigits: 2 },
          );

          return (
            <Box
              key={item.id}
              sx={{
                display: 'flex',
                alignItems: { xs: 'flex-start', md: 'center' },
                flexWrap: { xs: 'wrap', md: 'nowrap' },
                gap: { xs: 1.5, md: 2 },
                px: { xs: 1.5, sm: 2 },
                py: 1.5,
                borderBottom:
                  idx < sale.items.length - 1
                    ? `1px solid ${colors.neutral[300]}`
                    : 'none',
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
                  <Typography
                    variant="caption"
                    component="div"
                    sx={{ color: colors.content.body, wordBreak: 'break-word' }}
                  >
                    {`Cantidad: ${item.quantity}, Variante: ${item.attributes.join(', ')}`}
                  </Typography>
                )}
              </Box>

              {/* Meta row: en xs/sm ocupa fila propia debajo del nombre; en md+ es inline */}
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: { xs: 1, md: 2 },
                  flexBasis: { xs: '100%', md: 'auto' },
                  minWidth: 0,
                }}
              >
                <Box
                  sx={{
                    px: { xs: 0, md: 2 },
                    borderLeft: {
                      xs: 'none',
                      md: `1px solid ${colors.neutral[300]}`,
                    },
                    minWidth: 0,
                  }}
                >
                  <Typography variant="caption" component="div">
                    SKU: {item.sku ?? '-'}
                  </Typography>
                </Box>

                <Box
                  sx={{
                    px: { xs: 0, md: 2 },
                    borderLeft: {
                      xs: 'none',
                      md: `1px solid ${colors.neutral[300]}`,
                    },
                    minWidth: 0,
                  }}
                >
                  <Typography
                    variant="body1"
                    sx={{
                      fontWeight: 600,
                      whiteSpace: { xs: 'normal', md: 'nowrap' },
                    }}
                  >
                    Productos: $ {productosTotal}
                  </Typography>
                </Box>
              </Box>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
};