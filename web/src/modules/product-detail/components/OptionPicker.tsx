import { ButtonBase, Stack, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import type { ProductDetailOption, ProductDetailOptionValue } from '@/types/product';

interface ChoiceProps {
  selected: boolean;
  muted: boolean;
}

const BOLD = 700;
const CHIP_PADDING_X = 1.5;
const MUTED_OPACITY = 0.4;

const forwardedProps = (prop: PropertyKey) => prop !== 'selected' && prop !== 'muted';

const Chip = styled(ButtonBase, { shouldForwardProp: forwardedProps })<ChoiceProps>(
  ({ theme, selected, muted }) => ({
    minWidth: 48,
    height: 40,
    padding: theme.spacing(0, CHIP_PADDING_X),
    borderRadius: 20,
    border: `2px solid ${selected ? theme.palette.primary.main : 'transparent'}`,
    backgroundColor: theme.palette.grey[100],
    color: muted ? theme.palette.text.disabled : theme.palette.text.primary,
    textDecoration: muted ? 'line-through' : 'none',
    fontWeight: selected ? BOLD : 'normal',
  })
);

const Swatch = styled(ButtonBase, { shouldForwardProp: forwardedProps })<ChoiceProps>(
  ({ theme, selected, muted }) => ({
    width: 40,
    height: 40,
    borderRadius: '50%',
    padding: 3,
    border: `2px solid ${selected ? theme.palette.primary.main : 'transparent'}`,
    opacity: muted ? MUTED_OPACITY : 1,
  })
);

const SwatchFill = styled('span', { shouldForwardProp: (prop) => prop !== 'color' })<{
  color: string;
}>(({ theme, color }) => ({
  display: 'block',
  width: '100%',
  height: '100%',
  borderRadius: '50%',
  backgroundColor: color,
  border: `1px solid ${theme.palette.divider}`,
}));

export interface Props {
  option: ProductDetailOption;
  selectedValueId: number | undefined;
  isAvailable: (value: ProductDetailOptionValue) => boolean;
  onSelect: (value: ProductDetailOptionValue) => void;
}

export function OptionPicker({ option, selectedValueId, isAvailable, onSelect }: Props) {
  const selectedValue = option.values.find((value) => value.id === selectedValueId);

  return (
    <Stack spacing={1}>
      <Typography variant="body2" color="text.secondary">
        {option.name}:{' '}
        <Typography component="span" variant="body2" fontWeight={700} color="text.primary">
          {selectedValue?.value}
        </Typography>
      </Typography>
      <Stack direction="row" flexWrap="wrap" gap={1} role="radiogroup" aria-label={option.name}>
        {option.values.map((value) => {
          const choiceProps = {
            role: 'radio',
            'aria-checked': value.id === selectedValueId,
            selected: value.id === selectedValueId,
            muted: !isAvailable(value),
            onClick: () => onSelect(value),
          };

          return value.hexCode === null ? (
            <Chip key={value.id} {...choiceProps}>
              {value.value}
            </Chip>
          ) : (
            <Swatch key={value.id} {...choiceProps} aria-label={value.value} title={value.value}>
              <SwatchFill color={value.hexCode} />
            </Swatch>
          );
        })}
      </Stack>
    </Stack>
  );
}
