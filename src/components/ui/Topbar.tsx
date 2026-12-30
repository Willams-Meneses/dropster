import { useState } from 'react';
import { Box, IconButton, InputAdornment, TextField, Typography, Badge } from '@mui/material';
import { Menu, Search, ShoppingCart, Notifications, Close } from '@mui/icons-material';
import { useLocation } from 'react-router-dom';
import { colors } from '@/theme/palette';
import { routesConfig } from '@/config/routes.config';
import { BackButton } from './buttons/BackButton';
import { useCartTotalItems } from '@/store/cartStore';
import { CartDrawer } from '../products/cart/CartDrawer';

const TOPBAR_HEIGHT = 72;

interface TopbarProps {
  onMenuClick?: () => void;
}

const Topbar = ({ onMenuClick }: TopbarProps) => {
  const { pathname } = useLocation();
  const config = routesConfig[pathname] ?? { title: '', showSearch: false };
  const totalItems = useCartTotalItems();
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  // Reset mobile search when pathname changes (render-time state adjustment).
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setMobileSearchOpen(false);
  }

  const iconButtonSx = {
    backgroundColor: colors.white,
    borderRadius: '100%',
    width: 40,
    height: 40,
    flexShrink: 0,
    '&:hover': { backgroundColor: colors.neutral[200] },
  } as const;

  const searchFieldSx = {
    '& .MuiOutlinedInput-root': {
      borderRadius: '100px',
      backgroundColor: colors.white,
      height: '40px',
      '& fieldset': { borderColor: 'transparent' },
      '&:hover fieldset': { borderColor: colors.neutral[300] },
      '&.Mui-focused fieldset': { borderColor: colors.brand.orange },
    },
  } as const;

  return (
    <>
      <Box
        component="header"
        sx={{
          height: TOPBAR_HEIGHT,
          display: 'flex',
          alignItems: 'center',
          pl: { xs: 2, md: 3 },
          pr: { xs: 2, md: '25px' },
          gap: { xs: 1.5, md: 2 },
          backgroundColor: { xs: 'rgba(248, 248, 248, 0.92)', md: 'transparent' },
          backdropFilter: { xs: 'blur(8px)', md: 'none' },
          position: 'fixed',
          top: 0,
          left: { xs: 0, md: 260 },
          right: 0,
          zIndex: 800,
        }}
      >
        {/* Mobile hamburger — xs only */}
        <IconButton
          aria-label="Abrir menú"
          onClick={onMenuClick}
          sx={{ ...iconButtonSx, display: { xs: 'inline-flex', md: 'none' } }}
        >
          <Menu sx={{ fontSize: 22, color: colors.content.heading }} />
        </IconButton>

        {/* Back button */}
        {config.showBackButton && (
          <Box sx={{ display: 'flex', alignContent: 'center', flexShrink: 0 }}>
            <BackButton />
          </Box>
        )}

        {/* Page title */}
        <Typography
          variant="h5"
          sx={{
            fontWeight: 700,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            minWidth: 0,
            color: colors.content.heading,
          }}
        >
          {config.title}
        </Typography>

        {/* Search — md+ inline. Wrapped in a flex Box so growth is guaranteed. */}
        {config.showSearch && (
          <Box
            sx={{
              flex: 1,
              minWidth: 0,
              mx: 2,
              display: { xs: 'none', md: 'block' },
            }}
          >
            <TextField
              placeholder="Buscar productos y más..."
              size="small"
              fullWidth
              sx={searchFieldSx}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search sx={{ color: colors.content.muted, fontSize: 20 }} />
                    </InputAdornment>
                  ),
                },
              }}
            />
          </Box>
        )}

        {/* Actions — ml:auto keeps them pinned right in every config */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 'auto', flexShrink: 0 }}>
          {config.showSearch && (
            <IconButton
              aria-label={mobileSearchOpen ? 'Cerrar búsqueda' : 'Buscar'}
              onClick={() => setMobileSearchOpen((v) => !v)}
              sx={{ ...iconButtonSx, display: { xs: 'inline-flex', md: 'none' } }}
            >
              {mobileSearchOpen ? (
                <Close sx={{ fontSize: 20, color: colors.content.heading }} />
              ) : (
                <Search sx={{ fontSize: 20, color: colors.content.heading }} />
              )}
            </IconButton>
          )}

          <IconButton sx={iconButtonSx} onClick={() => setIsCartOpen(true)}>
            <Badge badgeContent={totalItems} color="error" overlap="circular">
              <ShoppingCart sx={{ fontSize: 20, color: colors.content.heading }} />
            </Badge>
          </IconButton>

          <IconButton sx={iconButtonSx}>
            <Badge badgeContent={1} color="error" overlap="circular">
              <Notifications sx={{ fontSize: 20, color: colors.content.heading }} />
            </Badge>
          </IconButton>
        </Box>
      </Box>

      {/* Mobile expanded search — dropdown below topbar */}
      {config.showSearch && mobileSearchOpen && (
        <Box
          sx={{
            display: { xs: 'flex', md: 'none' },
            position: 'fixed',
            top: TOPBAR_HEIGHT,
            left: 0,
            right: 0,
            px: 2,
            pb: 1,
            pt: 1,
            zIndex: 799,
            backgroundColor: 'rgba(248, 248, 248, 0.92)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <TextField
            placeholder="Buscar productos y más..."
            size="small"
            fullWidth
            autoFocus
            sx={searchFieldSx}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Search sx={{ color: colors.content.muted, fontSize: 20 }} />
                  </InputAdornment>
                ),
              },
            }}
          />
        </Box>
      )}

      <CartDrawer open={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </>
  );
};

export { TOPBAR_HEIGHT };
export default Topbar;