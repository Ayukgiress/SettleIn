import { render } from '@testing-library/react-native';
import { StatusBadge } from '@/components/StatusBadge';

describe('StatusBadge', () => {
  it('renders pending status', () => {
    const { getByText } = render(<StatusBadge status="pending" />);
    expect(getByText('pending')).toBeTruthy();
  });

  it('renders completed status', () => {
    const { getByText } = render(<StatusBadge status="completed" />);
    expect(getByText('completed')).toBeTruthy();
  });
});