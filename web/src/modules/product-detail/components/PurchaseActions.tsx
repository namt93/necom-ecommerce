import { useState } from 'react';
import { Alert, Box, Button, Snackbar, Stack } from '@mui/material';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router';
import { QuantityStepper } from '@/components/quantity-stepper/QuantityStepper';
import { UNAUTHORIZED } from '@/constants/auth';
import { COPY } from '@/constants/copy';
import { ROUTE_NAMES } from '@/config/routeNames';
import { useMutationAddCartItem } from '@/services/api/cart';
import { useAuth } from '@/services/auth/useAuth';

const TOAST_DURATION_MS = 5000;

const addErrorMessage = (serverError: string | undefined): string => {
  if (serverError === 'Out of stock') return COPY.productDetail.soldOutError;
  if (serverError === 'Cart is full') return COPY.productDetail.cartFullError;
  return COPY.productDetail.addError;
};

export interface Props {
  variantId: string | undefined;
  quantity: number;
  onQuantityChange: (quantity: number) => void;
  inStock: boolean;
  compact?: boolean;
}

export function PurchaseActions({
  variantId,
  quantity,
  onQuantityChange,
  inStock,
  compact = false,
}: Props) {
  const { isAuthenticated, isLoading, login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const addItem = useMutationAddCartItem();
  const [toastOpen, setToastOpen] = useState(false);
  const closeToast = () => setToastOpen(false);

  const add = (id: string) => {
    if (!isAuthenticated) {
      void navigate(ROUTE_NAMES.login, { state: { returnTo: location } });
      return;
    }
    closeToast();
    addItem.mutate(
      { variantId: id, quantity },
      {
        onSuccess: () => setToastOpen(true),
        onError: (error) => {
          if (error.response?.status === UNAUTHORIZED) {
            void login(`${location.pathname}${location.search}`);
            return;
          }
          setToastOpen(true);
        },
      }
    );
  };

  return (
    <Stack direction="row" spacing={1.5} alignItems="center">
      <QuantityStepper
        quantity={quantity}
        onChange={onQuantityChange}
        label={COPY.productDetail.quantity}
        sx={{ display: compact ? { xs: 'none', sm: 'flex' } : 'flex' }}
      />
      <Box sx={{ flex: 1 }}>
        <Button
          variant="contained"
          size={compact ? 'medium' : 'large'}
          fullWidth
          disabled={!inStock || !variantId || isLoading || addItem.isPending}
          onClick={() => variantId && add(variantId)}
          sx={{ whiteSpace: 'nowrap' }}
        >
          {inStock ? COPY.productDetail.addToCart : COPY.products.outOfStock}
        </Button>
      </Box>
      <Snackbar
        open={toastOpen}
        autoHideDuration={TOAST_DURATION_MS}
        onClose={(_event, reason) => reason !== 'clickaway' && closeToast()}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        {addItem.isError ? (
          <Alert severity="error" variant="filled" onClose={closeToast}>
            {addErrorMessage(addItem.error.response?.data.error)}
          </Alert>
        ) : (
          <Alert
            severity="success"
            variant="filled"
            action={
              <Button component={RouterLink} to={ROUTE_NAMES.cart} color="inherit" size="small">
                {COPY.productDetail.viewCart}
              </Button>
            }
          >
            {COPY.productDetail.addedToCart}
          </Alert>
        )}
      </Snackbar>
    </Stack>
  );
}
