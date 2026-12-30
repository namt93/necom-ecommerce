import { useState } from 'react';
import { matchPath, useLocation } from 'react-router';
import { ADDRESS_PROMPT_DISMISSED_KEY } from '@/constants/auth';
import { ROUTE_NAMES } from '@/config/routeNames';
import { COPY } from '@/constants/copy';
import { AddressFormDialog } from '@/modules/addresses/components/AddressFormDialog';
import { useQueryAddresses } from '@/services/api/addresses';

const HIDDEN_ON: string[] = [ROUTE_NAMES.addresses, ROUTE_NAMES.login];

export function AddressPrompt() {
  const { data } = useQueryAddresses();
  const { pathname } = useLocation();
  const [dismissed, setDismissed] = useState(false);

  const isHidden =
    dismissed ||
    HIDDEN_ON.some((path) => matchPath(path, pathname)) ||
    localStorage.getItem(ADDRESS_PROMPT_DISMISSED_KEY) !== null;

  if (data?.total !== 0 || isHidden) return null;

  const dismiss = () => {
    localStorage.setItem(ADDRESS_PROMPT_DISMISSED_KEY, 'true');
    setDismissed(true);
  };

  return (
    <AddressFormDialog
      title={COPY.addresses.form.promptTitle}
      message={COPY.addresses.form.promptMessage}
      cancelLabel={COPY.addresses.form.later}
      canChooseDefault={false}
      onClose={dismiss}
    />
  );
}
