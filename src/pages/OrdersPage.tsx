import React, { useState } from 'react';
import { Box } from '@mui/material';
import { PageHeader } from '@/components/ui/PageHeader';
import { FilterBar } from '@/components/ui/FilterBar';
import { StatusTabs, type TabItem } from '@/components/ui/StatusTabs';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { OrdersTable } from '@/components/orders/OrdersTable';
import { useOrders } from '@/hooks/useOrders';
import { DEFAULT_SORT_OPTIONS, EMPTY_FILTER_OPTIONS } from '@/store/tableOptions.store';
import type { OrderStatus } from '@/types/order.type';
import { useNavigate } from 'react-router-dom';

const STATUS_TAB_MAP: Record<string, OrderStatus | 'all'> = {
  all: 'all',
  pending_payment: 'pending_payment',
  paid: 'paid',
  delivered: 'delivered',
  cancelled: 'cancelled',
  not_delivered: 'not_delivered',
};

const OrdersPage: React.FC = () => {
  const { orders, isLoading, error, refetch, payOrder, payingOrderId } = useOrders();
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [filter, setFilter] = useState('');
  const navigate = useNavigate();

  const countByStatus = (status: OrderStatus) =>
    orders.filter((o) => o.status === status).length;

  const countTiendanube = orders.filter((o) => o.channel === 'tiendanube').length;

  const tabs: TabItem[] = [
    { value: 'all', label: 'Todas', count: orders.length },
    { value: 'tiendanube', label: 'Tiendanube', count: countTiendanube },
    { value: 'pending_payment', label: 'Pendiente de pago', count: countByStatus('pending_payment') },
    { value: 'paid', label: 'En proceso', count: countByStatus('paid') },
    { value: 'delivered', label: 'Entregado', count: countByStatus('delivered') },
    { value: 'cancelled', label: 'Cancelado', count: countByStatus('cancelled') },
    { value: 'not_delivered', label: 'No entregado', count: countByStatus('not_delivered') },
  ];

  const filteredOrders = orders.filter((o) => {
    if (activeTab === 'tiendanube') {
      if (o.channel !== 'tiendanube') return false;
    } else {
      const tabStatus = STATUS_TAB_MAP[activeTab];
      if (tabStatus !== 'all' && o.status !== tabStatus) return false;
    }
    if (search && !o.storeName.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const handlePay = async (id: string) => {
    const checkoutUrl = await payOrder(id);
    if (checkoutUrl) {
      // Redirige a la URL externa en la MISMA pestaña
      window.location.href = checkoutUrl;
    }
  };

  const handleView = (id: string) => {
    navigate(`/dashboard/orders/${id}`);
  };

  if (isLoading) return <LoadingScreen message="Cargando órdenes..." />;
  if (error) return <ErrorMessage message={error} onRetry={refetch} />;

  return (
    <Box sx={{ px: 0, mt: { xs: 2, md: 3 }, minWidth: 0 }}>
      <PageHeader
        title="Pedidos"
        description="Visualiza las compras que tus clientes hayan hecho en tus tiendas y paga a tus proveedores para completar las operaciones."
      />

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar por nombre, SKU o Tags"
        sortValue={sort}
        onSortChange={setSort}
        sortOptions={DEFAULT_SORT_OPTIONS}
        filterValue={filter}
        onFilterChange={setFilter}
        filterOptions={EMPTY_FILTER_OPTIONS}
      />

      <StatusTabs tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} />

      <Box sx={{ mt: 2, minWidth: 0 }}>
        {filteredOrders.length === 0 ? (
          <ErrorMessage message="No se encontraron órdenes para este filtro." onRetry={refetch} />
        ) : (
          <OrdersTable
            rows={filteredOrders}
            onPay={handlePay}
            onView={handleView}
            payingOrderId={payingOrderId}
          />
        )}
      </Box>
    </Box>
  );
};

export default OrdersPage;