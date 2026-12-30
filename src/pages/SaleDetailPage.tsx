import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Box, Button } from '@mui/material';
import { useSaleDetail } from '@/hooks/useSaleDetail';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { saleService } from '@/services/sale.service';
import { PageHeader } from '@/components/ui/PageHeader';
import { SaleStatusSection } from '@/components/my-sales/detail/SaleStatusSection';
import { SaleDetailItems } from '@/components/my-sales/detail/SaleDetailItems';
import { SaleDetailSidebar } from '@/components/my-sales/detail/SaleDetailSidebar';

const SaleDetailPage: React.FC = () => {
  const { id = '' } = useParams<{ id: string }>();
  const { sale, isLoading, error, refetch } = useSaleDetail(id);
  const [isDispatching, setIsDispatching] = useState(false);

  const handleDispatch = async () => {
    setIsDispatching(true);
    try {
      await saleService.dispatchSale(id);
      refetch();
    } catch {
      // TODO: mostrar error al usuario
    } finally {
      setIsDispatching(false);
    }
  };

  if (isLoading) return <LoadingScreen message="Cargando venta..." />;
  if (error || !sale)
    return <ErrorMessage message={error ?? 'Venta no encontrada.'} onRetry={refetch} />;

  const canDispatch = sale.status === 'paid';

  return (
    <Box sx={{ px: 0, mt: { xs: 2, md: 3 }, pb: 4, minWidth: 0 }}>
      <PageHeader
        title={`Pedido #${sale.orderNumber}`}
        actions={
          canDispatch ? (
            <Button
              variant="contained"
              onClick={handleDispatch}
              disabled={isDispatching}
              sx={{ width: { xs: '100%', sm: 'auto' } }}
            >
              {isDispatching ? 'Despachando...' : 'Imprimir etiqueta'}
            </Button>
          ) : undefined
        }
      />
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 360px' },
          gap: { xs: 3, md: 6 },
          alignItems: 'start',
          minWidth: 0,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <SaleStatusSection status={sale.status} />
          <SaleDetailItems sale={sale} />
        </Box>

        <Box
          sx={{
            position: { md: 'sticky' },
            top: { md: 24 },
            minWidth: 0,
          }}
        >
          <SaleDetailSidebar sale={sale} />
        </Box>
      </Box>
    </Box>
  );
};

export default SaleDetailPage;