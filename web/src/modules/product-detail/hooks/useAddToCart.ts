import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { UNAUTHORIZED } from '@/constants/auth';
import { COPY } from '@/constants/copy';
import { ROUTE_NAMES } from '@/config/routeNames';
import { QUANTITY_PARAM, VARIANT_PARAM } from '@/constants/productParams';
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
  const [toast, setToast] = useState<{ open: boolean; errorMessage: string | null }>({
    open: false,
    errorMessage: null,
  });
  const closeToast = () => setToast((current) => ({ ...current, open: false }));

  const add = (variantId: string, quantity: number) => {
    const search = new URLSearchParams(location.search);
    search.set(VARIANT_PARAM, variantId);
    search.set(QUANTITY_PARAM, String(quantity));
    const returnTo = { ...location, search: `?${search.toString()}` };

    if (!isAuthenticated) {
      void navigate(ROUTE_NAMES.login, { state: { returnTo } });
      return;
    }
    closeToast();
    addItem.mutate(
      { variantId, quantity },
      {
        onSuccess: () => setToast({ open: true, errorMessage: null }),
        onError: (error) => {
          if (error.response?.status === UNAUTHORIZED) {
            void login(`${returnTo.pathname}${returnTo.search}`);
            return;
          }
          setToast({ open: true, errorMessage: addErrorMessage(error.response?.data.error) });
        },
      }
    );
  };

  return {
    add,
    isBusy: isLoading || addItem.isPending,
    toast: { ...toast, onClose: closeToast },
  };
}

export type AddToCart = ReturnType<typeof useAddToCart>;
