import React, { useMemo, useState } from 'react';
import { Box, Typography } from '@mui/material';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusTabs, type TabItem } from '@/components/ui/StatusTabs';
import { FilterBar, type FilterOption, type SortOption } from '@/components/ui/FilterBar';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { ReturnsList } from '@/components/returns/ReturnsList';
import { ReturnDetailDrawer } from '@/components/returns/ReturnDetailDrawer';
import { useMyReturns } from '@/hooks/useMyReturns';
import { useReturnsStore } from '@/store/table.store';
import type { ReturnRequest } from '@/types/return.type';

const SORT_OPTIONS: SortOption[] = [
  { value: 'newest', label: 'Más nuevo primero' },
  { value: 'oldest', label: 'Más antiguo primero' },
  { value: 'name_asc', label: 'Nombre A-Z' },
  { value: 'name_desc', label: 'Nombre Z-A' },
];

const FILTER_OPTIONS: FilterOption[] = [];

const ReturnsPage: React.FC = () => {
  const { returns, isLoading, error, refetch } = useMyReturns();
  const { activeTab, filters, setActiveTab, setSearch, setSort, setFilter } = useReturnsStore();

  const [selectedReturn, setSelectedReturn] = useState<ReturnRequest | null>(null);

  const counts = useMemo(() => {
    return {
      in_progress: returns.filter(
        (r) => r.status === 'submitted' || r.status === 'under_review',
      ).length,
      approved: returns.filter((r) => r.status === 'approved').length,
      rejected: returns.filter((r) => r.status === 'rejected').length,
      returned: returns.filter((r) => r.status === 'returned').length,
      all: returns.length,
    };
  }, [returns]);

  const tabs: TabItem[] = useMemo(
    () => [
      { value: 'in_progress', label: 'En proceso', count: counts.in_progress },
      { value: 'approved', label: 'Aprobadas', count: counts.approved },
      { value: 'rejected', label: 'Rechazadas', count: counts.rejected },
      { value: 'returned', label: 'Devueltas', count: counts.returned },
      { value: 'all', label: 'Todas', count: counts.all },
    ],
    [counts],
  );

  const filteredReturns = useMemo(() => {
    const search = filters.search.trim().toLowerCase();

    const byTab = returns.filter((ret) => {
      switch (activeTab) {
        case 'in_progress':
          return ret.status === 'submitted' || ret.status === 'under_review';
        case 'approved':
          return ret.status === 'approved';
        case 'rejected':
          return ret.status === 'rejected';
        case 'returned':
          return ret.status === 'returned';
        case 'all':
        default:
          return true;
      }
    });

    const bySearch =
      search.length === 0
        ? byTab
        : byTab.filter((ret) => {
            const matchesCode = ret.requestCode.toLowerCase().includes(search);
            const matchesOrder = ret.orderNumber.toLowerCase().includes(search);
            const matchesReason = ret.reason.toLowerCase().includes(search);
            const matchesProduct = ret.selectedProducts.some((p) =>
              p.productName.toLowerCase().includes(search),
            );
            return matchesCode || matchesOrder || matchesReason || matchesProduct;
          });

    return [...bySearch].sort((a, b) => {
      switch (filters.sort) {
        case 'oldest':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case 'name_asc':
          return a.requestCode.localeCompare(b.requestCode);
        case 'name_desc':
          return b.requestCode.localeCompare(a.requestCode);
        case 'newest':
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });
  }, [returns, activeTab, filters.search, filters.sort]);

  if (isLoading) {
    return (
      <Box sx={{ py: 8 }}>
        <LoadingScreen message="Cargando devoluciones..." fullScreen={false} />
      </Box>
    );
  }

  if (error) {
    return <ErrorMessage message={error} onRetry={refetch} />;
  }

  return (
    <Box sx={{ minWidth: 0 }}>
      <PageHeader
        title="Devoluciones"
        description="Historial de solicitudes de devolución y soporte"
      />

      <StatusTabs tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} />

      <FilterBar
        searchValue={filters.search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar por código, pedido, motivo o producto"
        sortValue={filters.sort}
        onSortChange={setSort}
        sortOptions={SORT_OPTIONS}
        filterValue={filters.filter}
        onFilterChange={setFilter}
        filterOptions={FILTER_OPTIONS}
      />

      {filteredReturns.length === 0 ? (
        <Box sx={{ py: 8, textAlign: 'center' }}>
          <Typography variant="body1" color="text.secondary">
            No tenés solicitudes de devolución en esta categoría.
          </Typography>
        </Box>
      ) : (
        <ReturnsList returns={filteredReturns} onViewDetail={setSelectedReturn} />
      )}

      <ReturnDetailDrawer
        open={Boolean(selectedReturn)}
        returnRequest={selectedReturn}
        onClose={() => setSelectedReturn(null)}
      />
    </Box>
  );
};

export default ReturnsPage;