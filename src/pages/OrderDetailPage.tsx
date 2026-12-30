import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Box, Button, Fab } from '@mui/material';
import ChatBubbleOutlineOutlinedIcon from '@mui/icons-material/ChatBubbleOutlineOutlined';
import { useOrderDetail } from '@/hooks/useOrderDetail';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { OrderStatusSection } from '@/components/orders/detail/OrderStatusSection';
import { OrderDetailProducts } from '@/components/orders/detail/OrderDetailProducts';
import { OrderDetailSidebar } from '@/components/orders/detail/OrderDetailSidebar';
import { orderService } from '@/services/order.service';
import { PageHeader } from '@/components/ui/PageHeader';
import { ActionsMenu, type ActionsMenuItem } from '@/components/ui/buttons/ActionsMenu';
import { useAuthStore } from '@/store/auth.store';
import { useActiveReturnForm } from '@/hooks/useActiveReturnForm';
import { shouldShowSupportFab } from '@/utils/returnEligibility';
import SupportReturnDrawer from '@/components/orders/SupportReturnDrawer';

const OrderDetailPage: React.FC = () => {
  const { id = '' } = useParams<{ id: string }>();
  const { order, isLoading, error, refetch } = useOrderDetail(id);
  const user = useAuthStore((s) => s.user);
  const [supportOpen, setSupportOpen] = useState(false);

  // Solo consulta GET /return-forms/active si es DROPSHIPPER y la orden NO es Tiendanube.
  const enabled = Boolean(
    order &&
      user?.role === 'DROPSHIPPER' &&
      (order.channel || '').toLowerCase() !== 'tiendanube',
  );
  const { form: activeForm } = useActiveReturnForm({ enabled });

  const canShowSupportFab = Boolean(
    order &&
      (order.channel || '').toLowerCase() !== 'tiendanube' &&
      shouldShowSupportFab(order, user?.role, activeForm),
  );

  const handlePay = async () => {
    try {
      const { checkoutUrl } = await orderService.initiatePayment(id);
      window.location.href = checkoutUrl;
    } catch {
      // TODO: mostrar error al usuario
    }
  };

  const handleCancel = () => {
    console.log('Cancelar pedido:', id);
  };

  if (isLoading) return <LoadingScreen message="Cargando pedido..." />;
  if (error || !order)
    return <ErrorMessage message={error ?? 'Pedido no encontrado.'} onRetry={refetch} />;

  const isPendingPayment = order.status === 'pending_payment';
  const isTiendanube = order.channel === 'tiendanube';

  const menuActions: ActionsMenuItem[] = [
    {
      label: 'Cancelar pedido',
      onClick: handleCancel,
      danger: true,
    },
  ];

  return (
    <Box sx={{ px: 0, mt: { xs: 2, md: 3 }, minWidth: 0 }}>
      <PageHeader
        title={`Pedido #${order.orderNumber}`}
        actions={
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              flexWrap: 'wrap',
            }}
          >
            {isPendingPayment && (
              <Button variant="contained" onClick={handlePay}>
                Pagar
              </Button>
            )}
            <ActionsMenu actions={menuActions} ariaLabel="Acciones del pedido" />
          </Box>
        }
      />

      {/* ── Two-column layout ── */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 360px' },
          gap: { xs: 3, md: 6 },
          alignItems: 'start',
          minWidth: 0,
        }}
      >
        {/* Left column */}
        <Box sx={{ minWidth: 0 }}>
          <OrderStatusSection status={order.status} isTiendanube={isTiendanube} />
          <OrderDetailProducts subOrders={order.subOrders} isTiendanube={isTiendanube} />
        </Box>

        {/* Right column */}
        <Box
          sx={{
            position: { md: 'sticky' },
            top: { md: 24 },
            minWidth: 0,
          }}
        >
          <OrderDetailSidebar order={order} />
        </Box>
      </Box>

      {/* Floating support/return button — internal platform orders only, eligible only */}
      {activeForm && canShowSupportFab && !isTiendanube && (
        <Fab
          color="primary"
          aria-label="Soporte y devoluciones"
          onClick={() => setSupportOpen(true)}
          sx={{
            position: 'fixed',
            bottom: { xs: 16, md: 24 },
            right: { xs: 16, md: 24 },
            zIndex: 1200,
          }}
        >
          <ChatBubbleOutlineOutlinedIcon />
        </Fab>
      )}

      {/* Drawer mounts only while open. */}
      {activeForm && supportOpen && !isTiendanube && (
        <SupportReturnDrawer
          order={order}
          form={activeForm}
          open={supportOpen}
          onClose={() => setSupportOpen(false)}
          onSuccess={() => {
            refetch();
          }}
        />
      )}
    </Box>
  );
};

export default OrderDetailPage;