import { useEffect, useState } from 'react';
import { Box, Typography, Button, Divider, Grid, IconButton } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import GenericDrawer from '@/components/ui/drawer/GenericDrawer';
import { useCartStore, useCartTotalItems, useCartTotalPrice } from '@/store/cartStore';
import { useCreateOrder } from '@/hooks/useCreateOrder';
import { checkoutSchema, type CheckoutFormValues } from '@/schemas/checkout.schema';
import { CartItemCard } from './CartItemCard';
import { CheckoutForm } from './CheckoutForm';
import { CartSummary } from './CartSummary';
import { SuccessModal } from './SuccessModal';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { useAuthStore } from '@/store/auth.store';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
}

type CartStep = 'cart' | 'checkout';

const emptyFormValues: CheckoutFormValues = {
  firstName: '',
  lastName: '',
  dni: '',
  phone: '',
  street: '',
  height: '',
  province: '',
  city: '',
  postalCode: '',
  country: '',
};

export const CartDrawer = ({ open, onClose }: CartDrawerProps) => {
  const { items, updateQuantity, removeItem } = useCartStore();
  const totalItems = useCartTotalItems();
  const totalPrice = useCartTotalPrice();
  const { createOrder, isLoading, success, setSuccess } = useCreateOrder();
  const user = useAuthStore((s) => s.user);

  const isBuyStockMode = items.length > 0 && items[0].isBuyStock === true;
  const [step, setStep] = useState<CartStep>('cart');
  const [orderNumber, setOrderNumber] = useState<string>('');

  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isValid },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    mode: 'onChange',
    defaultValues: emptyFormValues,
  });

  useEffect(() => {
    if (open && isBuyStockMode && user) {
      reset({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        dni: user.dni || '',
        phone: user.phone || '',
        street: user.street || '',
        height: user.height || '',
        province: user.province || '',
        city: user.city || '',
        postalCode: user.postalCode || '',
        country: user.country || 'Argentina',
      });
    }
  }, [open, isBuyStockMode, user, reset]);

  const postalCode = watch('postalCode');

  const handleGoToCheckout = () => {
    setOrderNumber(String(Math.floor(10000000 + Math.random() * 90000000)));
    setStep('checkout');
  };

  const handleBackToCart = () => setStep('cart');

  const handleCreateOrder = handleSubmit(async (values) => {
    await createOrder(values);
  });

  const handleClearAddress = () => {
    reset(emptyFormValues);
  };

  const handleClose = () => {
    setStep('cart');
    reset(emptyFormValues);
    onClose();
  };

  const handleSuccessClose = () => {
    setSuccess(false);
    setStep('cart');
    reset(emptyFormValues);
    onClose();
  };

  const canCreateOrder = isValid && items.length > 0 && !isLoading;

  return (
    <>
      <GenericDrawer
        open={open}
        onClose={handleClose}
        width={step === 'cart' ? 600 : 960}
        title={
          step === 'cart' ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="h2">Carrito</Typography>
              <Box
                sx={{
                  bgcolor: 'error.main',
                  color: 'white',
                  borderRadius: '50%',
                  width: 24,
                  height: 24,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Typography variant="caption" sx={{ fontWeight: 600, color: 'white' }}>
                  {totalItems}
                </Typography>
              </Box>
            </Box>
          ) : (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
              <IconButton onClick={handleBackToCart} size="small">
                <ArrowBackIcon fontSize="small" />
              </IconButton>
              <Typography variant="h2" noWrap sx={{ minWidth: 0 }}>
                Pedido #{orderNumber}
              </Typography>
            </Box>
          )
        }
        footer={
          step === 'cart' ? (
            items.length > 0 ? (
              <Button variant="contained" fullWidth onClick={handleGoToCheckout} sx={{ py: 1.5 }}>
                Continuar
              </Button>
            ) : null
          ) : (
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'center',
                width: '100%',
              }}
            >
              <Button
                variant="contained"
                onClick={handleCreateOrder}
                disabled={!canCreateOrder}
                sx={{ width: { xs: '100%', sm: 'auto' } }}
              >
                {isLoading ? 'Creando pedido...' : 'Crear pedido'}
              </Button>
            </Box>
          )
        }
      >
        {isLoading ? (
          <LoadingScreen message="Procesando pedido..." fullScreen={false} />
        ) : items.length === 0 ? (
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              minHeight: 200,
            }}
          >
            <Typography variant="body1" color="text.secondary">
              Tu carrito está vacío.
            </Typography>
          </Box>
        ) : step === 'cart' ? (
          <Box>
            {items.map((item) => (
              <Box key={item.variantId} sx={{ mb: 2 }}>
                <CartItemCard
                  item={item}
                  onUpdateQuantity={updateQuantity}
                  onRemove={removeItem}
                />
              </Box>
            ))}
          </Box>
        ) : (
          <Grid
            container
            spacing={{ xs: 3, md: 4 }}
            sx={{ height: { xs: 'auto', md: '100%' } }}
          >
            <Grid
              size={{ xs: 12, md: 6 }}
              sx={{
                height: { xs: 'auto', md: '100%' },
                minHeight: 0,
                overflowY: { xs: 'visible', md: 'auto' },
              }}
            >
              <CheckoutForm
                control={control}
                errors={errors}
                isBuyStock={isBuyStockMode}
                onClearAddress={handleClearAddress}
              />
            </Grid>

            <Grid
              size={{ xs: 12, md: 6 }}
              sx={{
                height: { xs: 'auto', md: '100%' },
                minHeight: 0,
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <Typography variant="h3" sx={{ mb: 2, flexShrink: 0 }}>
                Productos
              </Typography>

              {/* Only this zone scrolls on md+ when there are many products */}
              <Box
                sx={{
                  flex: 1,
                  minHeight: 0,
                  overflowY: { xs: 'visible', md: 'auto' },
                  pr: 0.5,
                }}
              >
                {items.map((item) => (
                  <Box key={item.variantId} sx={{ mb: 2 }}>
                    <CartItemCard
                      item={item}
                      onUpdateQuantity={updateQuantity}
                      onRemove={removeItem}
                    />
                  </Box>
                ))}
              </Box>

              <Box sx={{ flexShrink: 0 }}>
                <Divider sx={{ my: 2 }} />
                <CartSummary
                  totalPrice={totalPrice}
                  items={items}
                  postalCode={postalCode}
                  isFormValid={isValid}
                />
              </Box>
            </Grid>
          </Grid>
        )}
      </GenericDrawer>

      <SuccessModal open={success} onClose={handleSuccessClose} />
    </>
  );
};