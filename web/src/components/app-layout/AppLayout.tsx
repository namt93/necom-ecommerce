import {
  AppBar,
  Box,
  Container,
  Link,
  Toolbar,
  Typography,
} from '@mui/material';
import { Link as RouterLink, Outlet } from 'react-router';
import { ROUTE_NAMES } from '@/config/routeNames';
import logo from '@/assets/img/necom-logo.svg';
import { COPY } from '@/constants/copy';

export function AppLayout() {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AppBar
        component="header"
        position="static"
        color="inherit"
        elevation={0}
        sx={{ borderBottom: 1, borderColor: 'divider' }}
      >
        <Toolbar>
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
        </Toolbar>
      </AppBar>
      <Container component="main" maxWidth="lg" sx={{ flex: 1, py: 4 }}>
        <Outlet />
      </Container>
      <Box
        component="footer"
        sx={{ py: 3, borderTop: 1, borderColor: 'divider' }}
      >
        <Typography variant="body2" color="text.secondary" align="center">
          {COPY.footer}
        </Typography>
      </Box>
    </Box>
  );
}
