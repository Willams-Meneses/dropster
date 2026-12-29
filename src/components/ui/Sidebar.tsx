import { useState } from 'react';
import {
  Box,
  Button,
  Collapse,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
} from '@mui/material';
import {
  ExpandLess,
  ExpandMore,
  GridView,
  AccountCircle,
  Close as CloseIcon,
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/auth.store';
import { colors } from '@/theme/palette';
import starImg from '@/assets/svg/star-dashboard.svg';
import timerCheckImg from '@/assets/svg/timer-check-dashboard.svg';
import { Role } from '@/types/auth.types';
import { ShopIcon } from '../icons/ShopIcon';
import { ChartIcon } from '../icons/ChartIcon';
import { CashRegisterIcon } from '../icons/CashRegisterIcon';
import { OrdersIcon } from '../icons/OrdersIcon';
import { RefundIcon } from '../icons/RefundIcon';
import { PublishIcon } from '../icons/PublishIcon';

export const SIDEBAR_WIDTH = 252;

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
}

interface NavSection {
  section: string;
  items: NavItem[];
}

const NAV_DROPSHIPPER: NavSection = {
  section: 'Dropshipper',
  items: [
    { label: 'Mis tiendas', path: '/dashboard/my-stores', icon: <ShopIcon size={15} color="currentColor" /> },
    { label: 'Pedidos', path: '/dashboard/orders', icon: <OrdersIcon size={15} color="currentColor" /> },
    { label: 'Devoluciones', path: '/dashboard/devoluciones', icon: <RefundIcon size={15} color="currentColor" /> },
  ],
};

const NAV_PROVIDER: NavSection = {
  section: 'Proveedor',
  items: [
    { label: 'Mis publicaciones', path: '/dashboard/my-listings', icon: <PublishIcon size={15} color="currentColor" /> },
    { label: 'Resumen', path: '/dashboard/resumen', icon: <ChartIcon size={15} color="currentColor" /> },
    { label: 'Mis ventas', path: '/dashboard/my-sales', icon: <CashRegisterIcon size={15} color="currentColor" /> },
  ],
};

interface SidebarContentProps {
  onNavigate?: () => void;
  isMobile?: boolean;
}

const SidebarContent = ({ onNavigate, isMobile = false }: SidebarContentProps) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  const nav: NavSection[] =
    user?.role === Role.DROPSHIPPER
      ? [NAV_DROPSHIPPER]
      : user?.role === Role.PROVIDER
        ? [NAV_PROVIDER]
        : [];

  const [openSections, setOpenSections] = useState<Record<string, boolean>>(
    Object.fromEntries(nav.map((s) => [s.section, true])),
  );

  const toggleSection = (section: string) => {
    setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const isActive = (path: string) => pathname === path;

  const handleNavigate = (path: string) => {
    void navigate(path);
    onNavigate?.();
  };

  return (
    <Box
      component="nav"
      sx={{
        width: isMobile ? '100%' : SIDEBAR_WIDTH,
        height: '100%',
        backgroundColor: colors.white,
        borderRadius: isMobile ? 0 : 3,
        display: 'flex',
        flexDirection: 'column',
        position: isMobile ? 'static' : 'fixed',
        ...(isMobile ? {} : { top: 8, left: 8, bottom: 8 }),
        overflowY: 'auto',
        zIndex: 200,
        px: 2,
      }}
    >
      {/* Logo row */}
      <Box
        sx={{
          px: 3,
          pt: 3,
          pb: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Typography
          sx={{
            fontSize: '20px',
            fontWeight: 700,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color: colors.content.heading,
          }}
        >
          DROPPERS
        </Typography>
        {isMobile && (
          <IconButton onClick={onNavigate} size="small" aria-label="Cerrar menú">
            <CloseIcon fontSize="small" sx={{ color: colors.content.heading }} />
          </IconButton>
        )}
      </Box>

      {/* User card */}
      <Box
        sx={{
          px: 2,
          py: 3,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 0.5,
          borderRadius: '16px',
          border: '0.5px solid',
          borderColor: 'divider',
        }}
      >
        <Box
          sx={{
            width: 72,
            height: 72,
            borderRadius: '50%',
            backgroundColor: colors.neutral[200],
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mb: 1,
          }}
        >
          <AccountCircle sx={{ fontSize: 48, color: colors.neutral[400] }} />
        </Box>

        <Typography variant="caption" sx={{ color: colors.content.muted }}>
          0987654322
        </Typography>

        <Typography variant="h6" sx={{ textAlign: 'center' }}>
          {user?.firstName} {user?.lastName}
        </Typography>

        <Typography variant="caption" sx={{ color: colors.content.muted }}>
          {user?.email}
        </Typography>

        <Box sx={{ mt: 1.5, width: '100%', display: 'flex', flexDirection: 'column', gap: 0.75 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '2px', mr: 2 }}>
            <Typography
              variant="caption"
              sx={{ color: colors.content.muted, display: 'flex', alignItems: 'center' }}
            >
              <Box
                component="span"
                sx={{
                  mr: '-7px',
                  position: 'relative',
                  zIndex: 1,
                  fontSize: '12px',
                  fontWeight: 600,
                  color: colors.content.heading,
                }}
              >
                4.7
              </Box>
              <Box
                component="img"
                src={starImg}
                alt="star"
                sx={{ width: 15, height: 15, objectFit: 'cover', position: 'relative', zIndex: 0, ml: '3px' }}
              />
            </Typography>
            <Typography variant="caption" sx={{ color: colors.content.muted }}>
              Promedio de valoración
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box
              component="img"
              src={timerCheckImg}
              alt="timer check"
              sx={{ width: 19, height: 19, objectFit: 'cover', display: 'block' }}
            />
            <Typography variant="caption" sx={{ color: colors.content.muted }}>
              Despacha sus productos a tiempo
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Typography variant="caption" sx={{ color: colors.content.heading, fontWeight: 500 }}>
              +1000
            </Typography>
            <Typography variant="caption" sx={{ color: colors.content.muted }}>
              Ventas concretadas
            </Typography>
          </Box>
        </Box>

        <Button
          variant="outlined"
          fullWidth
          onClick={() => handleNavigate('/dashboard/my-profile')}
          sx={{ mt: 2, borderRadius: '100px', fontSize: '13px', py: 0.75 }}
        >
          Mi cuenta
        </Button>
      </Box>

      {/* Nav */}
      <List disablePadding sx={{ flex: 1, py: 1 }}>
        <ListItemButton
          onClick={() => handleNavigate('/dashboard')}
          sx={{
            mx: 1,
            borderRadius: '8px',
            pl: 1.5,
            backgroundColor: isActive('/dashboard') ? `${colors.brand.orange}18` : 'transparent',
            '&:hover': { backgroundColor: `${colors.brand.orange}10` },
          }}
        >
          <ListItemIcon sx={{ minWidth: 32 }}>
            <GridView
              fontSize="small"
              sx={{
                color: isActive('/dashboard') ? colors.brand.orange : colors.content.muted,
                fontSize: '14px',
              }}
            />
          </ListItemIcon>
          <ListItemText
            primary="Productos"
            slotProps={{
              primary: {
                sx: {
                  fontSize: '14px',
                  fontWeight: isActive('/dashboard') ? 600 : 400,
                  color: isActive('/dashboard') ? colors.brand.orange : colors.content.heading,
                },
              },
            }}
          />
        </ListItemButton>

        {nav.map(({ section, items }) => (
          <Box key={section}>
            <ListItemButton onClick={() => toggleSection(section)} sx={{ px: 2, py: 0.75 }}>
              <ListItemText
                primary={section}
                slotProps={{
                  primary: {
                    sx: { fontSize: '14px', fontWeight: 500, color: colors.content.body },
                  },
                }}
              />
              {openSections[section] ? (
                <ExpandLess fontSize="small" sx={{ color: colors.content.muted }} />
              ) : (
                <ExpandMore fontSize="small" sx={{ color: colors.content.muted }} />
              )}
            </ListItemButton>

            <Collapse in={openSections[section]} timeout="auto" unmountOnExit>
              <List disablePadding>
                {items.map((item) => (
                  <ListItemButton
                    key={item.path}
                    onClick={() => handleNavigate(item.path)}
                    sx={{
                      mx: 1,
                      borderRadius: '8px',
                      px: 0,
                      pl: '10px',
                      backgroundColor: isActive(item.path) ? `${colors.brand.orange}18` : 'transparent',
                      '&:hover': { backgroundColor: `${colors.brand.orange}10` },
                    }}
                  >
                    <ListItemIcon
                      sx={{
                        minWidth: 32,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-start',
                        mx: 0,
                        color: isActive(item.path) ? colors.brand.orange : colors.content.muted,
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          lineHeight: 0,
                          '& svg': { display: 'block' },
                        }}
                      >
                        {item.icon}
                      </Box>
                    </ListItemIcon>
                    <ListItemText
                      primary={item.label}
                      slotProps={{
                        primary: {
                          sx: {
                            fontSize: '14px',
                            fontWeight: isActive(item.path) ? 600 : 500,
                            color: isActive(item.path) ? colors.brand.orange : colors.content.muted,
                          },
                        },
                      }}
                    />
                  </ListItemButton>
                ))}
              </List>
            </Collapse>

            <Divider sx={{ my: 0.5, mx: 2 }} />
          </Box>
        ))}
      </List>
    </Box>
  );
};

interface SidebarProps {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

const Sidebar = ({ mobileOpen = false, onMobileClose }: SidebarProps) => {
  return (
    <>
      {/* Desktop fixed floating panel */}
      <Box sx={{ display: { xs: 'none', md: 'block' } }}>
        <SidebarContent />
      </Box>

      {/* Mobile / tablet temporary drawer */}
      <Drawer
        variant="temporary"
        open={Boolean(mobileOpen)}
        onClose={onMobileClose}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': {
            width: SIDEBAR_WIDTH,
            boxSizing: 'border-box',
            p: 0,
            borderRadius: '0 16px 16px 0',
            overflow: 'hidden',
          },
        }}
      >
        <SidebarContent onNavigate={onMobileClose} isMobile />
      </Drawer>
    </>
  );
};

export default Sidebar;