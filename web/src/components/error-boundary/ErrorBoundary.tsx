import { Component } from 'react';
import type { ReactNode } from 'react';
import { Button, Container, Stack, Typography } from '@mui/material';
import { COPY } from '@/constants/copy';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <Container maxWidth="sm" sx={{ py: 8 }}>
        <Stack spacing={2} alignItems="center" textAlign="center">
          <Typography variant="h5" component="h1">
            {COPY.errorBoundary.title}
          </Typography>
          <Typography color="text.secondary">
            {COPY.errorBoundary.message}
          </Typography>
          <Button variant="contained" onClick={() => window.location.reload()}>
            {COPY.errorBoundary.reload}
          </Button>
        </Stack>
      </Container>
    );
  }
}
