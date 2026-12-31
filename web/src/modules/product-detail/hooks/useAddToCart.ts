import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { UNAUTHORIZED } from '@/constants/auth';
import { COPY } from '@/constants/copy';
import { ROUTE_NAMES } from '@/config/routeNames';
import { useMutationAddCartItem } from '@/services/api/cart';
import { useAuth } from '@/services/auth/useAuth';

const addErrorMessage = (serverError: string | undefined): string => {
  if (serverError === 'Out of stock') return COPY.productDetail.soldOutError;
  if (serverError === 'Cart is full') return COPY.productDetail.cartFullError;
  return COPY.productDetail.addError;
};

export function useAddToCart() {
  const { isAuthenticated, isLoading, login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const addItem = useMutationAddCartItem();
  const [toastOpen, setToastOpen] = useState(false);
  const closeToast = () => setToastOpen(false);

  const add = (variantId: string, quantity: number) => {
    if (!isAuthenticated) {
      void navigate(ROUTE_NAMES.login, { state: { returnTo: location } });
      return;
    }
    closeToast();
    addItem.mutate(
      { variantId, quantity },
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

  return {
    add,
    isBusy: isLoading || addItem.isPending,
    toast: {
      open: toastOpen,
      errorMessage: addItem.isError ? addErrorMessage(addItem.error.response?.data.error) : null,
      onClose: closeToast,
    },
  };
}

export type AddToCart = ReturnType<typeof useAddToCart>;
