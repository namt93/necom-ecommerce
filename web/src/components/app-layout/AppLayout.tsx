import {
  AppBar,
  Badge,
  Box,
  Container,
  IconButton,
  Link,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  Logout as LogoutIcon,
  PersonOutline as AccountIcon,
  PlaceOutlined as AddressIcon,
  ShoppingCartOutlined as CartIcon,
} from '@mui/icons-material';
import { Link as RouterLink, Outlet } from 'react-router';
import { ROUTE_NAMES } from '@/config/routeNames';
import logo from '@/assets/img/necom-logo-light.svg';
import { COPY } from '@/constants/copy';
import { useQueryCart } from '@/services/api/cart';
import { useAuth } from '@/services/auth/useAuth';

export function AppLayout() {
  const { isAuthenticated, logout } = useAuth();
  const { data: cart } = useQueryCart();
  const cartCount = cart?.items.length ?? 0;
  const cartLabel = cartCount > 0 ? COPY.header.cartWithCount(cartCount) : COPY.header.cart;

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AppBar
        component="header"
        position="static"
        elevation={0}
        sx={{ bgcolor: 'common.black', color: 'common.white' }}
      >
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ justifyContent: 'space-between' }}>
            <Link
              component={RouterLink}
              to={ROUTE_NAMES.home}
              underline="none"
              sx={{ display: 'flex', alignItems: 'center' }}
            >
              <Box
                component="img"
                src={logo}
                alt={COPY.brand}
                sx={{ height: 36, width: 'auto', display: 'block' }}
              />
            </Link>
            <Stack direction="row" spacing={0.5}>
              {isAuthenticated && (
                <Tooltip title={COPY.header.addresses}>
                  <IconButton
                    component={RouterLink}
                    to={ROUTE_NAMES.addresses}
                    color="inherit"
                    aria-label={COPY.header.addresses}
                  >
                    <AddressIcon />
                  </IconButton>
                </Tooltip>
              )}
              {isAuthenticated ? (
                <Tooltip title={COPY.header.logout}>
                  <IconButton
                    color="inherit"
                    aria-label={COPY.header.logout}
                    onClick={() => void logout()}
                  >
                    <LogoutIcon />
                  </IconButton>
                </Tooltip>
              ) : (
                <Tooltip title={COPY.header.login}>
                  <IconButton
                    component={RouterLink}
                    to={ROUTE_NAMES.login}
                    color="inherit"
                    aria-label={COPY.header.login}
                  >
                    <AccountIcon />
                  </IconButton>
                </Tooltip>
              )}
              <Tooltip title={COPY.header.cart}>
                <IconButton
                  component={RouterLink}
                  to={ROUTE_NAMES.cart}
                  color="inherit"
                  aria-label={cartLabel}
                >
                  <Badge badgeContent={cartCount} color="error">
                    <CartIcon />
                  </Badge>
                </IconButton>
              </Tooltip>
            </Stack>
          </Toolbar>
        </Container>
      </AppBar>
      <Container component="main" maxWidth="lg" sx={{ flex: 1, py: 4 }}>
        <Outlet />
      </Container>
      <Box component="footer" sx={{ py: 3, borderTop: 1, borderColor: 'divider' }}>
        <Typography variant="body2" color="text.secondary" align="center">
          {COPY.footer}
        </Typography>
      </Box>
    </Box>
  );
}
