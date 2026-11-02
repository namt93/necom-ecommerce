import { useEffect, useState } from 'react';
import {
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
} from '@mui/material';
import { Clear as ClearIcon, Search as SearchIcon } from '@mui/icons-material';
import { COPY } from '@/constants/copy';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import {
  SEARCH_MAX_LENGTH,
  SORT_KEYS,
  isSortKey,
} from '@/modules/product-list/hooks/useProductListParams';
import type { ProductSortKey } from '@/modules/product-list/hooks/useProductListParams';

const SEARCH_DEBOUNCE_MS = 400;
const SORT_LABEL_ID = 'product-sort-label';

export interface Props {
  search: string;
  sort: ProductSortKey;
  onSearchChange: (value: string) => void;
  onSortChange: (value: ProductSortKey) => void;
}

export function ProductFilters({
  search,
  sort,
  onSearchChange,
  onSortChange,
}: Props) {
  const [input, setInput] = useState(search);
  const [syncedSearch, setSyncedSearch] = useState(search);
  const debouncedInput = useDebouncedValue(input, SEARCH_DEBOUNCE_MS);

  if (search !== syncedSearch) {
    setSyncedSearch(search);
    if (search !== input.trim()) setInput(search);
  }

  useEffect(() => {
    if (debouncedInput === input && debouncedInput.trim() !== search) {
      onSearchChange(debouncedInput);
    }
  }, [debouncedInput, input, search, onSearchChange]);

  const handleClear = () => {
    setInput('');
    onSearchChange('');
  };

  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      role="search"
      alignItems={{ sm: 'center' }}
    >
      <TextField
        size="small"
        value={input}
        placeholder={COPY.products.searchPlaceholder}
        onChange={(event) => setInput(event.target.value)}
        sx={{ flex: 1 }}
        inputProps={{
          'aria-label': COPY.products.searchLabel,
          maxLength: SEARCH_MAX_LENGTH,
        }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon />
            </InputAdornment>
          ),
          endAdornment: input ? (
            <InputAdornment position="end">
              <IconButton
                size="small"
                edge="end"
                aria-label={COPY.products.clearSearch}
                onClick={handleClear}
              >
                <ClearIcon fontSize="small" />
              </IconButton>
            </InputAdornment>
          ) : null,
        }}
      />
      <FormControl size="small" sx={{ minWidth: 180 }}>
        <InputLabel id={SORT_LABEL_ID}>{COPY.products.sortLabel}</InputLabel>
        <Select<ProductSortKey>
          labelId={SORT_LABEL_ID}
          label={COPY.products.sortLabel}
          value={sort}
          onChange={(event) => {
            if (isSortKey(event.target.value)) onSortChange(event.target.value);
          }}
        >
          {SORT_KEYS.map((key) => (
            <MenuItem key={key} value={key}>
              {COPY.products.sortOptions[key]}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    </Stack>
  );
}
