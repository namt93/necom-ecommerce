import { Alert, Button, Snackbar } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { COPY } from '@/constants/copy';
import { ROUTE_NAMES } from '@/config/routeNames';

const TOAST_DURATION_MS = 5000;

export interface Props {
  open: boolean;
  errorMessage: string | null;
  onClose: () => void;
}

export function AddToCartToast({ open, errorMessage, onClose }: Props) {
  return (
    <Snackbar
      open={open}
      autoHideDuration={TOAST_DURATION_MS}
      onClose={(_event, reason) => reason !== 'clickaway' && onClose()}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
    >
      {errorMessage ? (
        <Alert severity="error" variant="filled" onClose={onClose}>
          {errorMessage}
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
  );
}
