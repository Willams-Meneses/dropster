import React from 'react';
import { Box } from '@mui/material';
import { ReturnRequestCard } from './ReturnRequestCard';
import type { ReturnRequest } from '@/types/return.type';

interface ReturnsListProps {
  returns: ReturnRequest[];
  onViewDetail: (ret: ReturnRequest) => void;
}

export const ReturnsList: React.FC<ReturnsListProps> = ({ returns, onViewDetail }) => {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: { xs: 1.5, md: 2 },
        minWidth: 0,
      }}
    >
      {returns.map((ret) => (
        <Box key={ret.id} sx={{ minWidth: 0 }}>
          <ReturnRequestCard returnRequest={ret} onViewDetail={onViewDetail} />
        </Box>
      ))}
    </Box>
  );
};