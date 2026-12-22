// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter, Outlet, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { usePageEntrance } from './usePageEntrance.js';

function Layout() {
  const page = usePageEntrance();
  return (
    <>
      <nav>
        <Link to="/a">A</Link>
        <Link to="/b">B</Link>
        <Link to="/b?page=2">B, page 2</Link>
      </nav>
      <main>
        <div data-testid="page" key={page.key} className={page.className}>
          <Outlet />
        </div>
      </main>
    </>
  );
}

const draw = (path = '/a') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="a" element={<h1>Page A</h1>} />
          <Route path="b" element={<h1>Page B</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );

describe('the page entrance (motion guide L02, P02, P09)', () => {
  it('the first page of a visit appears as it is; a page reached after it comes in once', async () => {
    draw();
    expect(screen.getByTestId('page')).not.toHaveClass('mo-page');
    await userEvent.click(screen.getByRole('link', { name: 'B' }));
    expect(screen.getByRole('heading', { name: 'Page B' })).toBeInTheDocument();
    expect(screen.getByTestId('page')).toHaveClass('mo-page');
    await userEvent.click(screen.getByRole('link', { name: 'A' }));
    expect(screen.getByTestId('page')).toHaveClass('mo-page'); // back to the first page: it is a navigation too
  });

  it('a new path is a new box (the entrance plays again); the query string keeps the same page mounted, so a filter or a page number plays nothing', async () => {
    draw();
    await userEvent.click(screen.getByRole('link', { name: 'B' }));
    const box = screen.getByTestId('page');
    await userEvent.click(screen.getByRole('link', { name: 'B, page 2' }));
    expect(screen.getByTestId('page')).toBe(box);
    await userEvent.click(screen.getByRole('link', { name: 'A' }));
    expect(screen.getByTestId('page')).not.toBe(box);
  });

  it('the navigation around the page is never part of the entrance', async () => {
    draw();
    await userEvent.click(screen.getByRole('link', { name: 'B' }));
    expect(screen.getByRole('navigation').closest('.mo-page')).toBeNull();
  });
});
