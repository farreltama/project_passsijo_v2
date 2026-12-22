import { afterEach, describe, expect, it } from 'vitest';
import { showDemoUnavailable } from './demoBanner.js';

afterEach(() => {
  document.body.replaceChildren();
});

describe('the demo', () => {
  it('says so, instead of a blank page, when the browser refuses the service worker', () => {
    const root = document.createElement('div');
    root.textContent = 'old';
    document.body.append(root);
    showDemoUnavailable(root);
    expect(root.querySelector('[role=alert]')).toHaveTextContent('service worker');
  });

  it('draws no notice above the app', async () => {
    const module = await import('./demoBanner.js');
    expect(Object.keys(module)).toEqual(['showDemoUnavailable']);
  });
});
