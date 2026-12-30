import React from 'react';
import { Box, Typography, IconButton, Button } from '@mui/material';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import { colors } from '@/theme/palette';
import { StatusChip } from '@/components/ui/data-table/StatusChip';
import { SALE_STATUS_CONFIG } from '@/config/sale-status.config';
import { SaleItemsBox } from './SaleItemsBox';
import type { Sale } from '@/types/sale.type';
import { formatDate } from '@/utils/formatDate';

interface SaleCardProps {
  sale: Sale;
  onView?: (id: string) => void;
  onPrintLabel?: (id: string) => void;
  onMenuClick?: (id: string) => void;
}

export const SaleCard: React.FC<SaleCardProps> = ({
  sale,
  onView,
  onPrintLabel,
  onMenuClick,
}) => {
  return (
    <Box
      sx={{
        borderRadius: '12px',
        backgroundColor: colors.white,
        boxShadow: '0px 2px 12px rgba(0,0,0,0.08)',
        p: { xs: 2, sm: 2.5 },
        minWidth: 0,
      }}
    >
      {/* Fila 1: fecha / total / menú */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: { xs: 1, sm: 1.5 },
          mb: 1.5,
          minWidth: 0,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: { xs: 1, sm: 1.5 },
            flex: 1,
            minWidth: 0,
          }}
        >
          <Typography variant="subtitle1" sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
            {formatDate(sale.createdAt)} hs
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
          <Typography variant="h6" noWrap sx={{ minWidth: 0 }}>
            Total: $ {Number(sale.total).toLocaleString('es-AR', { minimumFractionDigits: 2 })}
          </Typography>
        </Box>
        <IconButton
          size="small"
          onClick={() => onMenuClick?.(sale.id)}
          aria-label="Más opciones de la venta"
          sx={{
            border: `1px solid ${colors.neutral[300]}`,
            borderRadius: '50%',
            ml: 'auto',
            flexShrink: 0,
          }}
        >
          <MoreHorizIcon fontSize="small" />
        </IconButton>
      </Box>

      {/* Fila 2: número de pedido / estado / acciones */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: { xs: 1, sm: 1.5 },
          pb: 2,
          mb: 2,
          borderBottom: `1px solid ${colors.neutral[300]}`,
          minWidth: 0,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: { xs: 1, sm: 1.5 },
            flexWrap: 'wrap',
            flex: 1,
            minWidth: 0,
          }}
        >
          <Typography
            variant="subtitle1"
            sx={{ minWidth: 0, wordBreak: 'break-word' }}
          >
            Número de pedido: #{sale.orderNumber}
          </Typography>
          <StatusChip config={SALE_STATUS_CONFIG[sale.status]} />
        </Box>

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            flexWrap: 'wrap',
            ml: 'auto',
            flexShrink: 0,
          }}
        >
          <Button
            variant="outlined"
            size="small"
            onClick={() => onView?.(sale.id)}
            sx={{
              py: { xs: 1, md: 0.5 },
              px: 1.5,
              minHeight: 36,
              textTransform: 'none',
            }}
          >
            Ver detalle
          </Button>
          {sale.status === 'paid' && (
            <Button
              variant="contained"
              size="small"
              onClick={() => onPrintLabel?.(sale.id)}
              sx={{
                py: { xs: 1, md: 0.5 },
                px: 1.5,
                minHeight: 36,
                textTransform: 'none',
              }}
            >
              Imprimir etiqueta
            </Button>
          )}
        </Box>
      </Box>

      {/* Items de la venta */}
      <SaleItemsBox sale={sale} />
    </Box>
  );
};