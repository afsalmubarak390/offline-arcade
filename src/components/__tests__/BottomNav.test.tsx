import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BottomNav } from '../BottomNav';

describe('BottomNav', () => {
  it('renders all 5 primary navigation tabs', () => {
    render(<BottomNav route={{ name: 'home' }} />);
    const links = screen.getAllByRole('link');
    // 5 nav tabs + 1 desktop brand logo link to #/
    const navTabLabels = ['Home', 'Categories', 'Favourites', 'Statistics', 'Settings'];
    for (const label of navTabLabels) {
      expect(screen.getByRole('link', { name: label })).toBeTruthy();
    }
    expect(links.length).toBeGreaterThanOrEqual(5);
  });

  it('marks the active route link with aria-current="page"', () => {
    const { rerender } = render(<BottomNav route={{ name: 'stats' }} />);
    expect(screen.getByRole('link', { name: 'Statistics' }).getAttribute('aria-current')).toBe(
      'page'
    );
    expect(screen.getByRole('link', { name: 'Home' }).getAttribute('aria-current')).toBeNull();

    rerender(<BottomNav route={{ name: 'categories', category: 'board' }} />);
    expect(screen.getByRole('link', { name: 'Categories' }).getAttribute('aria-current')).toBe(
      'page'
    );
  });

  it('hides navigation completely when hideNav is true', () => {
    const { container } = render(<BottomNav route={{ name: 'play', slug: 'chess' }} hideNav />);
    expect(container.innerHTML).toBe('');
    expect(screen.queryByRole('navigation')).toBeNull();
  });
});
