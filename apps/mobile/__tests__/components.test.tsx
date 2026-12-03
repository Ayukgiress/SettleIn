import { render } from '@testing-library/react-native';
import { StatusBadge } from '@/components/ui';

describe('StatusBadge', () => {
  it('renders in_progress variant', () => {
    const { getByText } = render(<StatusBadge variant="in_progress" />);
    expect(getByText('In progress')).toBeTruthy();
  });

  it('renders completed variant', () => {
    const { getByText } = render(<StatusBadge variant="completed" />);
    expect(getByText('Completed')).toBeTruthy();
  });

  it('renders pending variant', () => {
    const { getByText } = render(<StatusBadge variant="pending" />);
    expect(getByText('Pending')).toBeTruthy();
  });
});
