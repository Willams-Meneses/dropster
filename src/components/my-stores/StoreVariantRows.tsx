import React from 'react';
import { Box, IconButton, Tooltip, Typography } from '@mui/material';
import type { StoreListingVariant } from '@/types/store-listing.type';
import { StockInput } from '@/components/ui/data-table/StockInput';
import { PriceInput } from '@/components/ui/data-table/PriceInput';
import { RowActions } from '@/components/ui/data-table/RowActions';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import ShoppingCartCheckoutIcon from '@mui/icons-material/ShoppingCartCheckout';
import CachedIcon from '@mui/icons-material/Cached';
import { colors } from '@/theme/palette';

/** Estado de publicación compartido entre desktop y mobile. */
export function getProductPublishState(variants: StoreListingVariant[]) {
  const isProductPublished = variants.some(
    (v) =>
      Boolean(v.tiendanubeVariantId) &&
      v.tiendanubeVariantId !== 'null' &&
      v.tiendanubeVariantId !== '',
  );
  const canPublishProduct =
    !isProductPublished && variants.some((v) => v.publish === true && v.stock > 0);
  const canUpdateStock = isProductPublished && variants.some((v) => v.stock > 0);
  return { isProductPublished, canPublishProduct, canUpdateStock };
}

interface StoreVariantRowsProps {
  variants: StoreListingVariant[];
  productId: string;
  localPrices: Record<string, number>;
  onPriceChange: (variantId: string, price: number) => void;
  onPriceBlur: (variant: StoreListingVariant) => void;
  onRemove?: (tiendanubeProductId: string) => void;
  onPublish?: (productId: string) => void;
  onBuyStock?: (productId: string) => void;
}

/**
 * Grid de variantes (desktop) para "Mis Productos en Tienda".
 * El estado de `localPrices` y la lógica de `onBlur` viven en el padre
 * (`ProductsStoreTable`) para compartirse con la card mobile.
 */
export const StoreVariantRows: React.FC<StoreVariantRowsProps> = ({
  variants,
  productId,
  localPrices,
  onPriceChange,
  onPriceBlur,
  onRemove,
  onPublish,
  onBuyStock,
}) => {
  const { isProductPublished, canPublishProduct, canUpdateStock } =
    getProductPublishState(variants);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      {variants.map((variant, idx) => (
        <Box
          key={variant.dropshipperVariantId}
          sx={{
            display: 'grid',
            gridTemplateColumns: '80px 120px 120px 1fr auto',
            alignItems: 'center',
            gap: 1,
          }}
        >
          <StockInput value={variant.stock} disabled />
          <PriceInput value={variant.cost} disabled />
          <PriceInput
            value={localPrices[variant.dropshipperVariantId] ?? variant.sellPrice}
            onChange={(val) => onPriceChange(variant.dropshipperVariantId, val)}
            onBlur={() => onPriceBlur(variant)}
          />

          <Typography
            variant="caption"
            noWrap
            sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
          >
            {variant.name}
            {isProductPublished && idx === 0 && (
              <Box
                component="span"
                sx={{
                  px: 0.5,
                  borderRadius: 0.5,
                  bgcolor: 'success.main',
                  color: 'white',
                  fontSize: '0.6rem',
                  fontWeight: 'bold',
                  textTransform: 'uppercase',
                }}
              >
                Publicado
              </Box>
            )}
          </Typography>

          <RowActions
            visible={idx === 0}
            onDelete={() => onRemove?.(productId)}
            extraActions={
              <>
                <Tooltip title="Comprar Stock para Tiendanube">
                  <IconButton size="small" onClick={() => onBuyStock?.(productId)}>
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
                      onClick={() => onPublish?.(productId)}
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
      ))}
    </Box>
  );
};