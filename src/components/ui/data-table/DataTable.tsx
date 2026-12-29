import React from 'react';
import {
  Box,
  Checkbox,
  Typography,
  IconButton,
} from '@mui/material';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import { colors } from '@/theme/palette';

export interface ColumnDef<TRow> {
  key: string;
  header: React.ReactNode;
  width?: string | number;
  align?: 'left' | 'center' | 'right';
  render: (row: TRow, index: number) => React.ReactNode;
}

interface DataTableProps<TRow> {
  columns: ColumnDef<TRow>[];
  rows: TRow[];
  getRowKey: (row: TRow) => string;

  /** Si se pasa, se habilita la selección múltiple */
  selectedIds?: Set<string>;
  onSelectRow?: (id: string, checked: boolean) => void;
  onSelectAll?: (checked: boolean) => void;

  /** Slot para acciones bulk en el header (e.g. "Pagar selección") */
  bulkActions?: React.ReactNode;

  /** Acción de los tres puntos al final del header */
  onHeaderMenuClick?: () => void;

  emptyState?: React.ReactNode;

  /**
   * Si se pasa, en < md se renderiza esta card por fila en lugar de la tabla.
   * Recomendado para tablas densas (pedidos, publicaciones, etc.).
   */
  renderMobileCard?: (row: TRow, index: number) => React.ReactNode;

  /**
   * Ancho mínimo (px) de la tabla cuando NO se pasa renderMobileCard y se
   * permite scroll horizontal en mobile. Default: 720.
   */
  minTableWidth?: number | string;
}

export function DataTable<TRow>({
  columns,
  rows,
  getRowKey,
  selectedIds,
  onSelectRow,
  onSelectAll,
  bulkActions,
  onHeaderMenuClick,
  emptyState,
  renderMobileCard,
  minTableWidth = 720,
}: DataTableProps<TRow>): React.ReactElement {
  const hasSelection = selectedIds !== undefined;
  const allSelected = hasSelection && rows.length > 0 && rows.every((r) => selectedIds.has(getRowKey(r)));
  const someSelected = hasSelection && rows.some((r) => selectedIds.has(getRowKey(r)));

  const renderEmpty = () => (
    <Box sx={{ py: 6, textAlign: 'center' }}>
      {emptyState ?? (
        <Typography variant="body1" sx={{ color: 'text.secondary' }}>
          No hay resultados
        </Typography>
      )}
    </Box>
  );

  const renderBulkBar = () =>
    hasSelection && bulkActions ? (
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: 1.5,
          px: 2,
          py: 1,
          mb: 1,
        }}
      >
        <Box sx={{ mr: 'auto' }}>
          <Checkbox
            checked={allSelected}
            indeterminate={!allSelected && someSelected}
            onChange={(_, checked) => onSelectAll?.(checked)}
          />
        </Box>
        {bulkActions}
      </Box>
    ) : null;

  const renderTableBody = () => (
    <>
      {/* Table header row */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          px: 2,
          py: 1.5,
          borderRadius: '12px',
          backgroundColor: colors.white,
          boxShadow: '0px 2px 12px rgba(0,0,0,0.08)',
          mb: 1,
        }}
      >
        {hasSelection && (
          <Box sx={{ width: 32, flexShrink: 0 }}>
            <Checkbox
              checked={allSelected}
              indeterminate={!allSelected && someSelected}
              onChange={(_, checked) => onSelectAll?.(checked)}
            />
          </Box>
        )}

        {columns.map((col) => (
          <Box
            key={col.key}
            sx={{
              flex: col.width ? `0 0 ${col.width}` : 1,
              width: col.width,
              textAlign: col.align ?? 'left',
            }}
          >
            <Typography variant="subtitle1" sx={{ fontWeight: 500 }}>
              {col.header}
            </Typography>
          </Box>
        ))}

        {onHeaderMenuClick && (
          <Box sx={{ width: 32, flexShrink: 0, textAlign: 'right' }}>
            <IconButton size="small" onClick={onHeaderMenuClick} aria-label="Opciones">
              <MoreHorizIcon fontSize="small" />
            </IconButton>
          </Box>
        )}
      </Box>

      {renderBulkBar()}

      {rows.length === 0 ? (
        renderEmpty()
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {rows.map((row, index) => {
            const id = getRowKey(row);
            const isSelected = selectedIds?.has(id) ?? false;

            return (
              <Box
                key={id}
                sx={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 1,
                  px: 2,
                  py: 2,
                  borderRadius: '12px',
                  backgroundColor: colors.white,
                  boxShadow: '0px 2px 12px rgba(0,0,0,0.08)',
                  transition: 'box-shadow 0.15s',
                  '&:hover': { boxShadow: '0px 4px 16px rgba(0,0,0,0.12)' },
                }}
              >
                {hasSelection && (
                  <Box sx={{ width: 32, flexShrink: 0, pt: 0.5 }}>
                    <Checkbox
                      checked={isSelected}
                      onChange={(_, checked) => onSelectRow?.(id, checked)}
                    />
                  </Box>
                )}

                {columns.map((col) => (
                  <Box
                    key={col.key}
                    sx={{
                      flex: col.width ? `0 0 ${col.width}` : 1,
                      width: col.width,
                      textAlign: col.align ?? 'left',
                    }}
                  >
                    {col.render(row, index)}
                  </Box>
                ))}
              </Box>
            );
          })}
        </Box>
      )}
    </>
  );

  // Dual render: table on md+, mobile cards on xs/sm
  if (renderMobileCard) {
    return (
      <Box>
        {/* Desktop table */}
        <Box sx={{ display: { xs: 'none', md: 'block' } }}>{renderTableBody()}</Box>

        {/* Mobile cards */}
        <Box
          sx={{
            display: { xs: 'flex', md: 'none' },
            flexDirection: 'column',
            gap: 1.5,
          }}
        >
          {renderBulkBar()}
          {onHeaderMenuClick && (
            <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
              <IconButton size="small" onClick={onHeaderMenuClick} aria-label="Opciones">
                <MoreHorizIcon fontSize="small" />
              </IconButton>
            </Box>
          )}
          {rows.length === 0
            ? renderEmpty()
            : rows.map((row, index) => (
                <Box key={getRowKey(row)}>{renderMobileCard(row, index)}</Box>
              ))}
        </Box>
      </Box>
    );
  }

  // No mobile card: wrap in horizontal scroll so page never overflows
  return (
    <Box>
      <Box
        sx={{
          overflowX: 'auto',
          WebkitOverflowScrolling: 'touch',
          pb: 1,
        }}
      >
        <Box sx={{ minWidth: { xs: minTableWidth, md: '100%' } }}>{renderTableBody()}</Box>
      </Box>
    </Box>
  );
}