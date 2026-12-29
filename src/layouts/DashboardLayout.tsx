import { useState } from 'react';
import { Box } from '@mui/material';
import { Outlet } from 'react-router-dom';
import Sidebar, { SIDEBAR_WIDTH } from '@/components/ui/Sidebar';
import Topbar, { TOPBAR_HEIGHT } from '@/components/ui/Topbar';

const DashboardLayout = () => {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  return (
    <Box
      sx={{
        display: 'flex',
        minHeight: '100vh',
        height: { xs: 'auto', md: '100vh' },
        overflow: { xs: 'visible', md: 'hidden' },
        backgroundColor: '#f8f8f8',
      }}
    >
      <Sidebar
        mobileOpen={mobileSidebarOpen}
        onMobileClose={() => setMobileSidebarOpen(false)}
      />

      <Box
        component="main"
        sx={{
          marginLeft: { xs: 0, md: `${SIDEBAR_WIDTH}px` },
          width: { xs: '100%', md: `calc(100% - ${SIDEBAR_WIDTH}px)` },
          minHeight: '100vh',
          height: { md: '100vh' },
          overflow: { xs: 'visible', md: 'hidden' },
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <Topbar onMenuClick={() => setMobileSidebarOpen(true)} />

        <Box
          sx={{
            flexGrow: 1,
            mt: `${TOPBAR_HEIGHT}px`,
            px: { xs: 2, sm: 3, md: 0 },
            ml: { md: 4 },
            mr: { md: 3 },
            pb: { xs: 4, md: 3 },
            overflowY: { xs: 'visible', md: 'auto' },
            minWidth: 0,
          }}
        >
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
};

export default DashboardLayout;