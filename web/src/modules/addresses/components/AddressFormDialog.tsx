import {
  Alert,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControlLabel,
  Stack,
  TextField,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { useFormik } from 'formik';
import type { InferType } from 'yup';
import { COPY } from '@/constants/copy';
import { addressSchema } from '@/modules/addresses/addressSchema';
import { useMutationCreateAddress, useMutationUpdateAddress } from '@/services/api/addresses';
import type { Address } from '@/types/address';

const FIELDS = [
  { name: 'recipientName', autoComplete: 'name' },
  { name: 'phone', autoComplete: 'tel' },
  { name: 'addressLine', autoComplete: 'street-address' },
  { name: 'ward', autoComplete: 'address-level3' },
  { name: 'province', autoComplete: 'address-level1' },
] as const;

type FormValues = InferType<typeof addressSchema>;

export interface Props {
  title: string;
  message?: string;
  cancelLabel: string;
  address?: Address;
  canChooseDefault: boolean;
  onClose: () => void;
}

export function AddressFormDialog({
  title,
  message,
  cancelLabel,
  address,
  canChooseDefault,
  onClose,
}: Props) {
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
  const createAddress = useMutationCreateAddress();
  const updateAddress = useMutationUpdateAddress();
  const isSaving = createAddress.isPending || updateAddress.isPending;
  const hasFailed = createAddress.isError || updateAddress.isError;

  const formik = useFormik<FormValues>({
    initialValues: {
      recipientName: address?.recipientName ?? '',
      phone: address?.phone ?? '',
      addressLine: address?.addressLine ?? '',
      ward: address?.ward ?? '',
      province: address?.province ?? '',
      isDefault: false,
    },
    validationSchema: addressSchema,
    onSubmit: (values) => {
      const { isDefault, ...fields } = addressSchema.cast(values);
      const body = isDefault ? { ...fields, isDefault } : fields;
      if (address) {
        updateAddress.mutate({ id: address.id, changes: body }, { onSuccess: onClose });
        return;
      }
      createAddress.mutate(body, { onSuccess: onClose });
    },
  });

  const close = () => {
    if (!isSaving) onClose();
  };

  return (
    <Dialog open fullWidth maxWidth="sm" fullScreen={fullScreen} onClose={close}>
      <form noValidate onSubmit={formik.handleSubmit}>
        <DialogTitle>{title}</DialogTitle>
        <DialogContent>
          <Stack spacing={2}>
            {message && <DialogContentText>{message}</DialogContentText>}
            {hasFailed && <Alert severity="error">{COPY.addresses.form.saveError}</Alert>}
            {FIELDS.map(({ name, autoComplete }) => {
              const error = formik.touched[name] ? formik.errors[name] : undefined;
              return (
                <TextField
                  key={name}
                  {...formik.getFieldProps(name)}
                  label={COPY.addresses.form[name]}
                  autoComplete={autoComplete}
                  type={name === 'phone' ? 'tel' : 'text'}
                  error={Boolean(error)}
                  helperText={error}
                  disabled={isSaving}
                  required
                  fullWidth
                  margin="dense"
                />
              );
            })}
            {canChooseDefault && (
              <FormControlLabel
                control={
                  <Checkbox
                    {...formik.getFieldProps({ name: 'isDefault', type: 'checkbox' })}
                    disabled={isSaving}
                  />
                }
                label={COPY.addresses.form.isDefault}
              />
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button color="inherit" onClick={close} disabled={isSaving}>
            {cancelLabel}
          </Button>
          <Button type="submit" variant="contained" disabled={isSaving}>
            {COPY.addresses.form.save}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
