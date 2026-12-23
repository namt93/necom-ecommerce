import { render, screen } from '@/test/test-utils';
import { ProductDetailLayout } from './ProductDetailLayout';

describe('ProductDetailLayout', () => {
  it('renders the gallery and the summary', () => {
    render(<ProductDetailLayout gallery={<p>gallery</p>} summary={<p>summary</p>} />);

    expect(screen.getByText('gallery')).toBeInTheDocument();
    expect(screen.getByText('summary')).toBeInTheDocument();
  });
});
