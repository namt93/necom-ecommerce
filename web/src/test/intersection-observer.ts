import { act } from '@testing-library/react';

const rect = (top: number): DOMRectReadOnly => ({
  top,
  bottom: top,
  left: 0,
  right: 0,
  x: 0,
  y: top,
  width: 0,
  height: 0,
  toJSON: () => ({}),
});

export class FakeIntersectionObserver implements IntersectionObserver {
  readonly root = null;
  readonly rootMargin = '';
  readonly scrollMargin = '';
  readonly thresholds = [];
  readonly callback: IntersectionObserverCallback;
  observe = jest.fn();
  unobserve = jest.fn();
  disconnect = jest.fn();
  takeRecords = () => [];

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
  }

  emit(isIntersecting: boolean, top: number, target: Element) {
    act(() =>
      this.callback(
        [
          {
            isIntersecting,
            boundingClientRect: rect(top),
            intersectionRatio: 0,
            intersectionRect: rect(0),
            rootBounds: null,
            target,
            time: 0,
          },
        ],
        this
      )
    );
  }
}

export function installIntersectionObserver() {
  const original = window.IntersectionObserver;
  const instances: FakeIntersectionObserver[] = [];

  window.IntersectionObserver = class extends FakeIntersectionObserver {
    constructor(callback: IntersectionObserverCallback) {
      super(callback);
      instances.push(this);
    }
  };

  return {
    latest: (): FakeIntersectionObserver => instances[instances.length - 1],
    restore: () => {
      window.IntersectionObserver = original;
    },
  };
}
