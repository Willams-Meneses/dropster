import React from 'react';
import { Box, Checkbox, Chip, Typography } from '@mui/material';
import { colors } from '@/theme/palette';
import type { Listing, ListingStatus } from '@/types/listings.type';
import { StatusChip, type StatusChipConfig } from '../ui/data-table/StatusChip';
import { DataTable, type ColumnDef } from '../ui/data-table/DataTable';
import { ProductCell } from '../ui/data-table/ProductCell';
import { VariantRows } from '../ui/data-table/VariantRows';
import { RowActions } from '../ui/data-table/RowActions';
import { StockInput } from '../ui/data-table/StockInput';
import { PriceInput } from '../ui/data-table/PriceInput';
import { VisibilityChip } from '../ui/data-table/VisibilityChip';

// ── Status chip config ───────────────────────────────────────────────────────

const LISTING_STATUS_CHIP: Record<ListingStatus, StatusChipConfig> = {
  active: {
    label: 'Activa',
    backgroundColor: colors.green.main,
    textColor: colors.white,
  },
  pending: {
    label: 'Pendiente',
    backgroundColor: colors.status.warning,
    textColor: colors.white,
  },
  in_review: {
    label: 'En revisión',
    backgroundColor: colors.status.warning,
    textColor: colors.white,
  },
  hidden: {
    label: 'Oculta',
    backgroundColor: colors.neutral[400],
    textColor: colors.white,
  },
  rejected: {
    label: 'Rechazada',
    backgroundColor: colors.status.error,
    textColor: colors.white,
  },
};

// ── Column definitions ───────────────────────────────────────────────────────

function buildColumns(
  onEdit?: (id: string) => void,
  onDelete?: (id: string) => void,
): ColumnDef<Listing>[] {
  return [
    {
      key: 'product',
      header: 'Producto',
      width: '260px',
      render: (row) => (
        <ProductCell
          name={row.name}
          imageUrl={row.imageUrl}
          tags={row.tags}
          statusConfig={LISTING_STATUS_CHIP[row.status]}
          extra={
            row.moderationNote ? (
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Motivo: {row.moderationNote}
              </Typography>
            ) : undefined
          }
        />
      ),
    },
    {
      key: 'variants',
      header: (
        <Box sx={{ display: 'grid', gridTemplateColumns: '80px 120px 120px 1fr auto', gap: 1 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 500 }}>Stock</Typography>
          <Typography variant="subtitle1" sx={{ fontWeight: 500 }}>Precio de venta</Typography>
          <Typography variant="subtitle1" sx={{ fontWeight: 500 }}>Precio sugerido</Typography>
          <Typography variant="subtitle1" sx={{ fontWeight: 500 }}>Variantes</Typography>
          <Typography variant="subtitle1" sx={{ fontWeight: 500 }}>Acciones</Typography>
        </Box>
      ),
      render: (row) => (
        <VariantRows
          variants={row.variants}
          hasIndividualActions
          onEdit={() => onEdit?.(row.id)}
          onDelete={() => onDelete?.(row.id)}
        />
      ),
    },
  ];
}

// ── Mobile card ──────────────────────────────────────────────────────────────

interface MobileListingCardProps {
  row: Listing;
  isSelected: boolean;
  onSelectRow?: (id: string, checked: boolean) => void;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
}

const MobileListingCard: React.FC<MobileListingCardProps> = ({
  row,
  isSelected,
  onSelectRow,
  onEdit,
  onDelete,
}) => (
  <Box
    sx={{
      p: 2,
      borderRadius: '12px',
      backgroundColor: colors.white,
      boxShadow: '0px 2px 12px rgba(0,0,0,0.08)',
      display: 'flex',
      flexDirection: 'column',
      gap: 1.5,
    }}
  >
    {/* Top row: selección + status + acciones */}
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <Checkbox
        checked={isSelected}
        onChange={(_, checked) => onSelectRow?.(row.id, checked)}
        sx={{ p: 0 }}
      />
      <StatusChip config={LISTING_STATUS_CHIP[row.status]} />
      <Box sx={{ ml: 'auto' }}>
        <RowActions
          onEdit={() => onEdit?.(row.id)}
          onDelete={() => onDelete?.(row.id)}
        />
      </Box>
    </Box>

    {/* Product summary */}
    <Box sx={{ display: 'flex', gap: 1.5 }}>
      {row.imageUrl && (
        <Box
          component="img"
          src={row.imageUrl}
          alt={row.name}
          sx={{
            width: 56,
            height: 56,
            objectFit: 'contain',
            borderRadius: 1,
            flexShrink: 0,
          }}
        />
      )}
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography
          variant="subtitle1"
          sx={{ color: colors.brand.orange, fontWeight: 600, lineHeight: 1.3 }}
        >
          {row.name}
        </Typography>
        {row.tags.length > 0 && (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
            {row.tags.map((tag) => (
              <Chip
                key={tag}
                label={tag}
                size="small"
                variant="outlined"
                sx={{ borderColor: colors.neutral[300] }}
              />
            ))}
          </Box>
        )}
        {row.moderationNote && (
          <Typography
            variant="caption"
            sx={{ color: 'text.secondary', display: 'block', mt: 0.5 }}
          >
            Motivo: {row.moderationNote}
          </Typography>
        )}
      </Box>
    </Box>

    {/* Variants */}
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      {row.variants.map((variant) => (
        <Box
          key={variant.id}
          sx={{
            bgcolor: colors.neutral[100],
            p: 1.5,
            borderRadius: 2,
            opacity: variant.visible ? 1 : 0.45,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1 }}>
            <Typography
              variant="body2"
              sx={{ fontWeight: 600, minWidth: 0, flex: 1 }}
              noWrap
            >
              {variant.name}
            </Typography>
            <VisibilityChip visible={variant.visible} />
          </Box>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 1,
            }}
          >
            <Box>
              <Typography
                variant="caption"
                sx={{ color: 'text.secondary', display: 'block', mb: 0.25 }}
              >
                Stock
              </Typography>
              <StockInput value={variant.stock} disabled={!variant.visible} />
            </Box>
            <Box>
              <Typography
                variant="caption"
                sx={{ color: 'text.secondary', display: 'block', mb: 0.25 }}
              >
                Venta
              </Typography>
              <PriceInput value={variant.droppersPrice} disabled={!variant.visible} />
            </Box>
            <Box>
              <Typography
                variant="caption"
                sx={{ color: 'text.secondary', display: 'block', mb: 0.25 }}
              >
                Sugerido
              </Typography>
              <PriceInput value={variant.suggestedPrice} disabled={!variant.visible} />
            </Box>
          </Box>
        </Box>
      ))}
    </Box>
  </Box>
);

// ── ListingsTable ────────────────────────────────────────────────────────────

interface ListingsTableProps {
  rows: Listing[];
  selectedIds: Set<string>;
  onSelectRow: (id: string, checked: boolean) => void;
  onSelectAll: (checked: boolean) => void;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
  bulkActions?: React.ReactNode;
}

export const ListingsTable: React.FC<ListingsTableProps> = ({
  rows,
  selectedIds,
  onSelectRow,
  onSelectAll,
  onEdit,
  onDelete,
  bulkActions,
}) => {
  const columns = buildColumns(onEdit, onDelete);

  const renderMobileCard = (row: Listing) => (
    <MobileListingCard
      row={row}
      isSelected={selectedIds.has(row.id)}
      onSelectRow={onSelectRow}
      onEdit={onEdit}
      onDelete={onDelete}
    />
  );

  return (
    <DataTable
      columns={columns}
      rows={rows}
      getRowKey={(row) => row.id}
      selectedIds={selectedIds}
      onSelectRow={onSelectRow}
      onSelectAll={(checked) => onSelectAll(checked)}
      bulkActions={bulkActions}
      onHeaderMenuClick={() => undefined}
      renderMobileCard={renderMobileCard}
    />
  );
};