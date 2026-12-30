import { useState } from 'react';
import React from 'react';
import {
  Box, Typography, Chip, IconButton, Tooltip, TextField, InputAdornment,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import AddPhotoAlternateOutlinedIcon from '@mui/icons-material/AddPhotoAlternateOutlined';
import type { VariantFormValue, Property } from '@/types/variant.type';
import { DataTable, type ColumnDef } from '@/components/ui/data-table/DataTable';
import { StockInput } from '@/components/ui/data-table/StockInput';
import { PriceInput } from '@/components/ui/data-table/PriceInput';
import { VisibilityChip } from '@/components/ui/data-table/VisibilityChip';
import { colors } from '@/theme/palette';
import { useProductFormStore } from '@/store/productForm.store';
import VariantEditDrawer from './VariantEditDrawer';
import VariantPhotosDrawer from './VariantPhotosDrawer';
import type { ImagePreview } from '@/utils/imageUtils';
import { formatPercentage } from '@/utils/format.utils';

interface VariantsTableProps {
  properties: Property[];
  variants: VariantFormValue[];
}

interface PropertyChipsRowProps {
  properties: Property[];
  onRemoveProperty: (index: number) => void;
}

const PropertyChipsRow: React.FC<PropertyChipsRowProps> = ({ properties, onRemoveProperty }) => (
  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mb: 3 }}>
    {properties.map((prop, idx) => (
      <Box key={prop.type + idx}>
        <Typography variant="subtitle1" sx={{ mb: 0.75 }}>{prop.name}</Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
          {prop.type === 'color'
            ? prop.values.map((cv) => (
              <Chip
                key={cv.name}
                label={cv.name}
                size="small"
                onDelete={() => onRemoveProperty(idx)}
                sx={{
                  bgcolor: cv.hex,
                  color: cv.hex === '#FFFFFF' || cv.hex === '#F9A825' ? colors.text.primary : '#fff',
                  '& .MuiChip-deleteIcon': {
                    color: cv.hex === '#FFFFFF' || cv.hex === '#F9A825' ? colors.text.primary : '#fff',
                  },
                }}
              />
            ))
            : prop.values.map((v) => (
              <Chip
                key={v}
                label={v}
                size="small"
                variant="outlined"
                onDelete={() => onRemoveProperty(idx)}
                sx={{ borderColor: colors.neutral[300] }}
              />
            ))}
        </Box>
      </Box>
    ))}
  </Box>
);

interface VariantCellProps {
  variant: VariantFormValue;
  index: number;
  onEditPhoto: (index: number) => void;
}

const VariantCell: React.FC<VariantCellProps> = ({ variant, index, onEditPhoto }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
    <Box
      onClick={() => onEditPhoto(index)}
      sx={{
        width: 100,
        height: 100,
        borderRadius: 2,
        bgcolor: colors.neutral[100],
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        cursor: 'pointer',
        border: '1.5px dashed',
        borderColor: colors.neutral[300],
        flexShrink: 0,
        transition: 'border-color 0.15s',
        '&:hover': { borderColor: 'primary.main' },
        position: 'relative',
      }}
    >
      {variant.images[0] ? (
        <Box
          component="img"
          src={variant.images[0].base64}
          alt="Foto variante"
          sx={{ width: '100%', height: '100%', objectFit: 'contain' }}
        />
      ) : (
        <>
          <AddPhotoAlternateOutlinedIcon sx={{ fontSize: 28, color: colors.neutral[400] }} />
          <Typography
            variant="caption"
            sx={{ color: colors.neutral[500], textAlign: 'center', px: 0.5, mt: 0.25 }}
          >
            Agregar foto
          </Typography>
        </>
      )}
    </Box>
    <Typography
      variant="subtitle1"
      sx={{ color: colors.brand.orange, fontWeight: 600, lineHeight: 1.4 }}
    >
      {variant.values.join(', ')}
    </Typography>
  </Box>
);

interface GainInputProps {
  cost: string;
  suggestedPrice: string;
  suggestedMargin: string;
  onChange: (newSuggestedPrice: string, newMargin: string) => void;
}

// GainInput con estado local para poder borrar el campo completo
const GainInput: React.FC<GainInputProps> = ({ cost, suggestedMargin, onChange }) => {
  const [isFocused, setIsFocused] = useState(false);
  const [localValue, setLocalValue] = useState('');
  const c = parseFloat(cost) || 0;

  const displayValue = isFocused ? localValue : formatPercentage(suggestedMargin);

  const handleFocus = () => {
    setLocalValue(formatPercentage(suggestedMargin));
    setIsFocused(true);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace('%', '').trim();
    setLocalValue(raw);
  };

  const handleBlur = () => {
    setIsFocused(false);
    const newMarginPct = parseFloat(localValue) || 0;
    if (c > 0 && newMarginPct > 0) {
      const newSP = c * (1 + newMarginPct / 100);
      onChange(newSP.toFixed(2), newMarginPct.toFixed(2));
    }
  };

  return (
    <TextField
      value={displayValue}
      onChange={handleChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
      slotProps={{ input: { endAdornment: <InputAdornment position="end">%</InputAdornment> } }}
      sx={{ width: '100%', maxWidth: { xs: '100%', sm: 120 } }}
    />
  );
};

export const VariantsTable: React.FC<VariantsTableProps> = ({ properties, variants }) => {
  const removeProperty = useProductFormStore((s) => s.removeProperty);
  const updateVariant = useProductFormStore((s) => s.updateVariant);
  const productPhotos = useProductFormStore((s) => s.productPhotos);
  const setProductPhotos = useProductFormStore((s) => s.setProductPhotos);

  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [photoIndex, setPhotoIndex] = useState<number | null>(null);
  const [photoSelected, setPhotoSelected] = useState<Set<string>>(new Set());

  const openPhoto = (index: number) => {
    const variant = variants[index];
    const assignedBase64s = new Set(variant.images.map((img) => img.base64));
    const preSelected = new Set(
      productPhotos
        .filter((p) => assignedBase64s.has(p.base64) || assignedBase64s.has(p.previewUrl))
        .map((p) => p.id),
    );
    setPhotoSelected(preSelected);
    setPhotoIndex(index);
  };

  const confirmPhoto = () => {
    if (photoIndex !== null) {
      const selected = productPhotos.filter((p) => photoSelected.has(p.id));
      updateVariant(photoIndex, {
        images: selected.map((p) => ({ base64: p.base64, mimetype: p.mimetype })),
      });
    }
    setPhotoIndex(null);
    setPhotoSelected(new Set());
  };

  const cancelPhoto = () => {
    setPhotoIndex(null);
    setPhotoSelected(new Set());
  };

  const handleAddProductPhotos = (newPhotos: ImagePreview[]) => {
    setProductPhotos([...productPhotos, ...newPhotos]);
  };

  const rows = variants.map((v, i) => ({ ...v, _idx: i }));

  const columns: ColumnDef<(typeof rows)[number]>[] = [
    {
      key: 'variant',
      header: 'Variante',
      width: '260px',
      render: (row) => (
        <VariantCell variant={row} index={row._idx} onEditPhoto={openPhoto} />
      ),
    },
    {
      key: 'stock',
      header: 'Stock',
      width: '90px',
      render: (row) => (
        <StockInput
          value={row.stock}
          onChange={(val) => updateVariant(row._idx, { stock: val })}
        />
      ),
    },
    {
      key: 'cost',
      header: 'Precio',
      width: '130px',
      render: (row) => (
        <PriceInput
          value={Number(row.cost)}
          onChange={(val) => {
            const margin = parseFloat(row.suggestedMargin) || 0;
            const newSP = margin > 0 ? val * (1 + margin / 100) : Number(row.suggestedPrice);
            updateVariant(row._idx, {
              cost: String(val),
              suggestedPrice: newSP.toFixed(2),
            });
          }}
        />
      ),
    },
    {
      key: 'suggestedPrice',
      header: 'Precio de venta sugerido',
      width: '160px',
      render: (row) => (
        <PriceInput
          value={Number(row.suggestedPrice)}
          onChange={(val) => {
            const c = parseFloat(row.cost) || 0;
            const newMargin = c > 0 ? (((val - c) / c) * 100).toFixed(2) : '0';
            updateVariant(row._idx, {
              suggestedPrice: String(val),
              suggestedMargin: newMargin,
            });
          }}
        />
      ),
    },
    {
      key: 'gain',
      header: 'Ganancia',
      width: '130px',
      render: (row) => (
        <GainInput
          cost={row.cost}
          suggestedPrice={row.suggestedPrice}
          suggestedMargin={row.suggestedMargin}
          onChange={(newSP, newMargin) =>
            updateVariant(row._idx, { suggestedPrice: newSP, suggestedMargin: newMargin })
          }
        />
      ),
    },
    {
      key: 'visibility',
      width: '100px',
      header: '',
      render: (row) => <VisibilityChip visible={row.visible} />,
    },
    {
      key: 'actions',
      header: 'Acciones',
      width: '60px',
      align: 'right',
      render: (row) => (
        <Tooltip title="Editar variante">
          <IconButton size="small" onClick={() => setEditIndex(row._idx)}>
            <EditIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      ),
    },
  ];

  const renderMobileCard = (row: (typeof rows)[number]) => (
    <Box
      sx={{
        p: 2,
        borderRadius: '12px',
        backgroundColor: colors.white,
        boxShadow: '0px 2px 12px rgba(0,0,0,0.08)',
      }}
    >
      {/* Top row: thumbnail clickable + label + visibility + edit */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
        <Box
          onClick={() => openPhoto(row._idx)}
          sx={{
            width: 56,
            height: 56,
            borderRadius: 2,
            bgcolor: colors.neutral[100],
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            cursor: 'pointer',
            border: '1.5px dashed',
            borderColor: colors.neutral[300],
            flexShrink: 0,
            '&:hover': { borderColor: 'primary.main' },
          }}
        >
          {row.images[0] ? (
            <Box
              component="img"
              src={row.images[0].base64}
              alt="Foto variante"
              sx={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          ) : (
            <AddPhotoAlternateOutlinedIcon
              sx={{ fontSize: 24, color: colors.neutral[400] }}
            />
          )}
        </Box>

        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            variant="subtitle1"
            sx={{
              color: colors.brand.orange,
              fontWeight: 600,
              lineHeight: 1.3,
            }}
          >
            {row.values.join(', ')}
          </Typography>
          <Box sx={{ mt: 0.5 }}>
            <VisibilityChip visible={row.visible} />
          </Box>
        </Box>

        <Tooltip title="Editar variante">
          <IconButton size="small" onClick={() => setEditIndex(row._idx)}>
            <EditIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      {/* 2x2 grid */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 1.5,
        }}
      >
        <Box>
          <Typography
            variant="caption"
            sx={{ color: 'text.secondary', display: 'block', mb: 0.25 }}
          >
            Stock
          </Typography>
          <StockInput
            value={row.stock}
            onChange={(val) => updateVariant(row._idx, { stock: val })}
          />
        </Box>
        <Box>
          <Typography
            variant="caption"
            sx={{ color: 'text.secondary', display: 'block', mb: 0.25 }}
          >
            Precio
          </Typography>
          <PriceInput
            value={Number(row.cost)}
            onChange={(val) => {
              const margin = parseFloat(row.suggestedMargin) || 0;
              const newSP = margin > 0 ? val * (1 + margin / 100) : Number(row.suggestedPrice);
              updateVariant(row._idx, {
                cost: String(val),
                suggestedPrice: newSP.toFixed(2),
              });
            }}
          />
        </Box>
        <Box>
          <Typography
            variant="caption"
            sx={{ color: 'text.secondary', display: 'block', mb: 0.25 }}
          >
            Sugerido
          </Typography>
          <PriceInput
            value={Number(row.suggestedPrice)}
            onChange={(val) => {
              const c = parseFloat(row.cost) || 0;
              const newMargin = c > 0 ? (((val - c) / c) * 100).toFixed(2) : '0';
              updateVariant(row._idx, {
                suggestedPrice: String(val),
                suggestedMargin: newMargin,
              });
            }}
          />
        </Box>
        <Box>
          <Typography
            variant="caption"
            sx={{ color: 'text.secondary', display: 'block', mb: 0.25 }}
          >
            Ganancia
          </Typography>
          <GainInput
            cost={row.cost}
            suggestedPrice={row.suggestedPrice}
            suggestedMargin={row.suggestedMargin}
            onChange={(newSP, newMargin) =>
              updateVariant(row._idx, {
                suggestedPrice: newSP,
                suggestedMargin: newMargin,
              })
            }
          />
        </Box>
      </Box>
    </Box>
  );

  if (properties.length === 0) return null;

  return (
    <>
      <Box>
        <PropertyChipsRow properties={properties} onRemoveProperty={removeProperty} />
        <DataTable
          columns={columns}
          rows={rows}
          getRowKey={(row) => row.values.join('-') + row._idx}
          renderMobileCard={renderMobileCard}
        />
      </Box>

      <VariantEditDrawer
        open={editIndex !== null}
        onClose={() => setEditIndex(null)}
        variant={editIndex !== null ? variants[editIndex] : null}
        variantIndex={editIndex}
        onSave={(index, patch) => updateVariant(index, patch)}
      />

      <VariantPhotosDrawer
        open={photoIndex !== null}
        onClose={cancelPhoto}
        onConfirm={confirmPhoto}
        variantLabel={
          photoIndex !== null ? variants[photoIndex].values.join(', ') : ''
        }
        productPhotos={productPhotos}
        selectedIds={photoSelected}
        onChange={setPhotoSelected}
        onAddProductPhotos={handleAddProductPhotos}
      />
    </>
  );
};