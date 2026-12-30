import React, { useState } from 'react';
import { Box, Chip, IconButton, Tooltip, Typography } from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import ShoppingCartCheckoutIcon from '@mui/icons-material/ShoppingCartCheckout';
import CachedIcon from '@mui/icons-material/Cached';
import type { StoreListing, StoreListingVariant } from '@/types/store-listing.type';
import { DataTable, type ColumnDef } from '@/components/ui/data-table/DataTable';
import { ProductCell } from '@/components/ui/data-table/ProductCell';
import { PriceInput } from '@/components/ui/data-table/PriceInput';
import { StockInput } from '@/components/ui/data-table/StockInput';
import { RowActions } from '@/components/ui/data-table/RowActions';
import { colors } from '@/theme/palette';
import { StoreVariantRows, getProductPublishState } from './StoreVariantRows';

// ── Column definitions ────────────────────────────────────────────────────────

function buildColumns(
  localPrices: Record<string, number>,
  onPriceChange: (variantId: string, price: number) => void,
  onPriceBlur: (variant: StoreListingVariant) => void,
  onRemove?: (productId: string) => void,
  onPublish?: (productId: string) => void,
  onBuyStock?: (productId: string) => void,
): ColumnDef<StoreListing>[] {
  return [
    {
      key: 'product',
      header: 'Producto',
      width: '260px',
      render: (row) => (
        <ProductCell name={row.name} imageUrl={row.imageUrl} tags={row.tags} />
      ),
    },
    {
      key: 'variants',
      header: (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: '80px 120px 120px 1fr auto',
            gap: 1,
          }}
        >
          <Typography variant="subtitle1" sx={{ fontWeight: 500 }}>Stock</Typography>
          <Typography variant="subtitle1" sx={{ fontWeight: 500 }}>Costo</Typography>
          <Typography variant="subtitle1" sx={{ fontWeight: 500 }}>Precio de venta</Typography>
          <Typography variant="subtitle1" sx={{ fontWeight: 500 }}>Variantes</Typography>
          <Typography variant="subtitle1" sx={{ fontWeight: 500 }}>Acciones</Typography>
        </Box>
      ),
      render: (row) => (
        <StoreVariantRows
          variants={row.variants}
          productId={row.productId}
          localPrices={localPrices}
          onPriceChange={onPriceChange}
          onPriceBlur={onPriceBlur}
          onRemove={onRemove}
          onPublish={onPublish}
          onBuyStock={onBuyStock}
        />
      ),
    },
  ];
}

// ── Mobile card ──────────────────────────────────────────────────────────────

interface MobileProductCardProps {
  row: StoreListing;
  localPrices: Record<string, number>;
  onPriceChange: (variantId: string, price: number) => void;
  onPriceBlur: (variant: StoreListingVariant) => void;
  onRemove?: (productId: string) => void;
  onPublish?: (productId: string) => void;
  onBuyStock?: (productId: string) => void;
}

const MobileProductCard: React.FC<MobileProductCardProps> = ({
  row,
  localPrices,
  onPriceChange,
  onPriceBlur,
  onRemove,
  onPublish,
  onBuyStock,
}) => {
  const { isProductPublished, canPublishProduct, canUpdateStock } =
    getProductPublishState(row.variants);

  return (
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
      {/* Header: thumbnail + nombre + acciones top-right */}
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

        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
            <Typography
              variant="subtitle1"
              sx={{
                color: colors.brand.orange,
                fontWeight: 600,
                lineHeight: 1.3,
                flex: 1,
                minWidth: 0,
              }}
            >
              {row.name}
              {isProductPublished && (
                <Box
                  component="span"
                  sx={{
                    display: 'inline-block',
                    ml: 1,
                    px: 0.75,
                    py: 0.25,
                    borderRadius: 0.5,
                    bgcolor: 'success.main',
                    color: 'white',
                    fontSize: '0.6rem',
                    fontWeight: 'bold',
                    textTransform: 'uppercase',
                    verticalAlign: 'middle',
                  }}
                >
                  Publicado
                </Box>
              )}
            </Typography>

            <Box sx={{ flexShrink: 0 }}>
              <RowActions
                onDelete={() => onRemove?.(row.productId)}
                extraActions={
                  <>
                    <Tooltip title="Comprar Stock para Tiendanube">
                      <IconButton
                        size="small"
                        onClick={() => onBuyStock?.(row.productId)}
                      >
                        <ShoppingCartCheckoutIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    <Tooltip
                      title={
                        isProductPublished
                          ? 'Actualizar Stock en Tiendanube'
                          : canPublishProduct
                            ? 'Publicar en Tiendanube'
                            : 'Comprá y recibí el stock para publicar'
                      }
                    >
                      <span>
                        <IconButton
                          size="small"
                          onClick={() => onPublish?.(row.productId)}
                          disabled={!canPublishProduct && !canUpdateStock}
                          sx={{
                            color: isProductPublished
                              ? colors.blue.main
                              : canPublishProduct
                                ? colors.brand.orangeDark
                                : colors.text.disabled,
                          }}
                        >
                          {isProductPublished ? (
                            <CachedIcon fontSize="small" />
                          ) : (
                            <CloudUploadIcon fontSize="small" />
                          )}
                        </IconButton>
                      </span>
                    </Tooltip>
                  </>
                }
              />
            </Box>
          </Box>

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
        </Box>
      </Box>

      {/* Variants as sub-cards */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {row.variants.map((variant) => (
          <Box
            key={variant.dropshipperVariantId}
            sx={{ bgcolor: colors.neutral[100], p: 1.5, borderRadius: 2 }}
          >
            <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>
              {variant.name}
            </Typography>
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
                <StockInput value={variant.stock} disabled />
              </Box>
              <Box>
                <Typography
                  variant="caption"
                  sx={{ color: 'text.secondary', display: 'block', mb: 0.25 }}
                >
                  Costo
                </Typography>
                <PriceInput value={variant.cost} disabled />
              </Box>
              <Box>
                <Typography
                  variant="caption"
                  sx={{ color: 'text.secondary', display: 'block', mb: 0.25 }}
                >
                  Precio venta
                </Typography>
                <PriceInput
                  value={localPrices[variant.dropshipperVariantId] ?? variant.sellPrice}
                  onChange={(val) =>
                    onPriceChange(variant.dropshipperVariantId, val)
                  }
                  onBlur={() => onPriceBlur(variant)}
                />
              </Box>
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
};

// ── ProductsStoreTable ────────────────────────────────────────────────────────

interface ProductsStoreTableProps {
  rows: StoreListing[];
  onRemove?: (productId: string) => void;
  onSellPriceChange?: (dropshipperVariantId: string, newPrice: number) => void;
  onPublish?: (productId: string) => void;
  onBuyStock?: (productId: string) => void;
}

export const ProductsStoreTable: React.FC<ProductsStoreTableProps> = ({
  rows,
  onRemove,
  onSellPriceChange,
  onPublish,
  onBuyStock,
}) => {
  // Estado compartido de precios locales (desktop + mobile)
  const [localPrices, setLocalPrices] = useState<Record<string, number>>(() => {
    const entries: [string, number][] = [];
    rows.forEach((r) =>
      r.variants.forEach((v) =>
        entries.push([v.dropshipperVariantId, v.sellPrice]),
      ),
    );
    return Object.fromEntries(entries);
  });

  const handlePriceChange = (variantId: string, price: number) => {
    setLocalPrices((prev) => ({ ...prev, [variantId]: price }));
  };

  const handlePriceBlur = (variant: StoreListingVariant) => {
    const current = localPrices[variant.dropshipperVariantId];
    if (current !== undefined && current !== variant.sellPrice && current > 0) {
      onSellPriceChange?.(variant.dropshipperVariantId, current);
    }
  };

  const columns = buildColumns(
    localPrices,
    handlePriceChange,
    handlePriceBlur,
    onRemove,
    onPublish,
    onBuyStock,
  );

  const renderMobileCard = (row: StoreListing) => (
    <MobileProductCard
      row={row}
      localPrices={localPrices}
      onPriceChange={handlePriceChange}
      onPriceBlur={handlePriceBlur}
      onRemove={onRemove}
      onPublish={onPublish}
      onBuyStock={onBuyStock}
    />
  );

  return (
    <DataTable
      columns={columns}
      rows={rows}
      getRowKey={(row) => row.productId}
      onHeaderMenuClick={() => undefined}
      renderMobileCard={renderMobileCard}
    />
  );
};