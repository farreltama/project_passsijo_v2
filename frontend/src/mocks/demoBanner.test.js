import { afterEach, describe, expect, it } from 'vitest';
import { showDemoBanner } from './demoBanner.js';

const settle = () => new Promise((resolve) => { setTimeout(resolve, 0); }); // a MutationObserver reports after the current task

afterEach(() => {
  delete document.documentElement.dataset.screen;
  document.body.replaceChildren();
});

describe('the demo notice', () => {
  it('names the fictional account, steps aside on the sign-in pages and comes back elsewhere', async () => {
    const root = document.createElement('div');
    document.body.append(root);
    const banner = showDemoBanner(root);
    expect(banner.nextElementSibling).toBe(root);
    expect(banner.textContent).toContain('raka_demo');
    expect(banner.hidden).toBe(false);

    document.documentElement.dataset.screen = 'sign-in';
    await settle();
    expect(banner.hidden).toBe(true);

    delete document.documentElement.dataset.screen;
    await settle();
    expect(banner.hidden).toBe(false);
  });

  it('starts hidden when it is drawn on a sign-in page', () => {
    document.documentElement.dataset.screen = 'sign-in';
    const root = document.createElement('div');
    document.body.append(root);
    expect(showDemoBanner(root).hidden).toBe(true);
  });
});
