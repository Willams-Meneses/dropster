import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Divider,
  Stack,
  Typography,
} from '@mui/material';
import GenericDrawer from '@/components/ui/drawer/GenericDrawer';
import { StatusChip } from '@/components/ui/data-table/StatusChip';
import { RETURN_STATUS_CONFIG } from '@/config/return-status.config';
import { colors } from '@/theme/palette';
import { formatPrice } from '@/utils/format.utils';
import type { ReturnRequest, ReturnStepAnswer } from '@/types/return.type';

interface ReturnDetailDrawerProps {
  open: boolean;
  returnRequest: ReturnRequest | null;
  onClose: () => void;
}

function renderAnswerValue(answer: ReturnStepAnswer): string {
  if (answer.selectedOption) return answer.selectedOption;
  if (answer.selectedOptions && answer.selectedOptions.length > 0) {
    return answer.selectedOptions.join(', ');
  }
  if (answer.textValue && answer.textValue.trim().length > 0) {
    return answer.textValue;
  }
  if (answer.selectedProducts && answer.selectedProducts.length > 0) {
    return answer.selectedProducts.map((p) => p.productName).join(', ');
  }
  return 'Sin respuesta';
}

export const ReturnDetailDrawer: React.FC<ReturnDetailDrawerProps> = ({
  open,
  returnRequest,
  onClose,
}) => {
  const navigate = useNavigate();

  if (!returnRequest) return null;

  const statusConfig = RETURN_STATUS_CONFIG[returnRequest.status];

  return (
    <GenericDrawer
      open={open}
      onClose={onClose}
      anchor="right"
      width={460}
      title={<Typography variant="h6">Solicitud {returnRequest.requestCode}</Typography>}
      footer={
        <Button variant="contained" fullWidth onClick={onClose}>
          Cerrar
        </Button>
      }
    >
      <Stack spacing={2.5}>
        {/* Estado + link al pedido */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
          <StatusChip config={statusConfig} />
          <Button
            variant="text"
            size="small"
            onClick={() => {
              onClose();
              void navigate(`/dashboard/orders/${returnRequest.orderId}`);
            }}
          >
            Pedido #{returnRequest.orderNumber}
          </Button>
        </Box>

        {/* Aviso si está aprobada */}
        {returnRequest.status === 'approved' && (
          <Alert severity="info">
            Tenés <strong>5 días hábiles</strong> para despachar el paquete de devolución con sus
            accesorios y embalaje original.
          </Alert>
        )}

        {/* Aviso si fue rechazada */}
        {returnRequest.status === 'rejected' && returnRequest.review?.rejectionReason && (
          <Alert severity="error">
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              Motivo del rechazo
            </Typography>
            <Typography variant="body2">{returnRequest.review.rejectionReason}</Typography>
            {returnRequest.review.note && (
              <Typography variant="caption" sx={{ display: 'block', mt: 0.5 }}>
                Nota: {returnRequest.review.note}
              </Typography>
            )}
          </Alert>
        )}

        <Divider />

        {/* Productos incluidos */}
        <Box>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            Productos incluidos
          </Typography>
          <Stack spacing={1.25}>
            {returnRequest.selectedProducts.map((prod) => (
              <Box
                key={`${prod.variantId}-${prod.originalIndex}`}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  p: 1.25,
                  border: `1px solid ${colors.neutral[200]}`,
                  borderRadius: 1.5,
                }}
              >
                {prod.imageUrl ? (
                  <Avatar src={prod.imageUrl} variant="rounded" sx={{ width: 48, height: 48 }} />
                ) : (
                  <Avatar
                    variant="rounded"
                    sx={{ width: 48, height: 48, bgcolor: colors.neutral[200] }}
                  />
                )}
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
                    {prod.productName}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                    {prod.variantLabel}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {prod.sku ? `SKU: ${prod.sku} · ` : ''}
                    x{prod.quantity} · {formatPrice(prod.unitPrice)}
                  </Typography>
                </Box>
              </Box>
            ))}
          </Stack>
        </Box>

        <Divider />

        {/* Motivo y explicación */}
        <Box>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            Motivo y explicación
          </Typography>
          <Stack spacing={0.75}>
            <Typography variant="body2">
              <strong>Motivo:</strong> {returnRequest.reason}
            </Typography>
            <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
              <strong>Explicación:</strong> {returnRequest.explanation}
            </Typography>
          </Stack>
        </Box>

        {/* Respuestas del formulario */}
        {returnRequest.answers.length > 0 && (
          <>
            <Divider />
            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Respuestas del formulario
              </Typography>
              <Stack spacing={1}>
                {returnRequest.answers.map((answer) => (
                  <Box
                    key={answer.stepId}
                    sx={{
                      bgcolor: colors.neutral[100],
                      borderRadius: 1.5,
                      p: 1.25,
                    }}
                  >
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                      {answer.prompt}
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                      {renderAnswerValue(answer)}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            </Box>
          </>
        )}

        {/* Imágenes de evidencia */}
        {returnRequest.images.length > 0 && (
          <>
            <Divider />
            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Imágenes adjuntas
              </Typography>
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: 1,
                }}
              >
                {returnRequest.images.map((img, index) => (
                  <Box
                    key={`${img.publicId}-${index}`}
                    component="img"
                    src={img.url}
                    alt={`Evidencia ${index + 1}`}
                    sx={{
                      width: '100%',
                      aspectRatio: '1',
                      objectFit: 'cover',
                      borderRadius: 1,
                      border: `1px solid ${colors.neutral[300]}`,
                    }}
                  />
                ))}
              </Box>
            </Box>
          </>
        )}
      </Stack>
    </GenericDrawer>
  );
};