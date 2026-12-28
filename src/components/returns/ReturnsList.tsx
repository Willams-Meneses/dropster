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
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {returns.map((ret) => (
        <ReturnRequestCard
          key={ret.id}
          returnRequest={ret}
          onViewDetail={onViewDetail}
        />
      ))}
    </Box>
  );
};