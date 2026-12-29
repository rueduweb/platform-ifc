import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';

import { CarouselDragDirective } from './carousel-drag';
import { CarouselAnimation } from '../services/carousel-animation';

@Component({
  standalone: true,
  imports: [CarouselDragDirective],
  template: '<div appCarouselDrag></div>',
})
class TestHostComponent {}

describe('CarouselDragDirective', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let animationMock: {
    startDrag: ReturnType<typeof vi.fn>;
    drag: ReturnType<typeof vi.fn>;
    endDrag: ReturnType<typeof vi.fn>;
  };

  let element: HTMLElement;

  beforeEach(async () => {
    animationMock = {
      startDrag: vi.fn(),
      drag: vi.fn(),
      endDrag: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [
        {
          provide: CarouselAnimation,
          useValue: animationMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();

    element = fixture.nativeElement.querySelector('[appCarouselDrag]');

    vi.spyOn(element, 'setPointerCapture').mockImplementation(() => {});
    vi.spyOn(element, 'releasePointerCapture').mockImplementation(() => {});
  });

  it('should create the directive', () => {
    expect(element).toBeTruthy();
  });

  it('should start dragging on pointerdown', () => {
    element.dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 1,
        clientX: 100,
      }),
    );

    expect(animationMock.startDrag).toHaveBeenCalledOnce();
    expect(element.setPointerCapture).toHaveBeenCalledWith(1);
  });

  it('should update the drag on pointermove', () => {
    vi.spyOn(performance, 'now')
      .mockReturnValueOnce(1000)
      .mockReturnValueOnce(1100);

    element.dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 1,
        clientX: 100,
      }),
    );

    element.dispatchEvent(
      new PointerEvent('pointermove', {
        pointerId: 1,
        clientX: 150,
      }),
    );

    expect(animationMock.drag).toHaveBeenCalledWith(50, 0.1);
  });

  it('should end dragging on pointerup', () => {
    element.dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 1,
        clientX: 100,
      }),
    );

    element.dispatchEvent(
      new PointerEvent('pointerup', {
        pointerId: 1,
      }),
    );

    expect(animationMock.endDrag).toHaveBeenCalledOnce();
    expect(element.releasePointerCapture).toHaveBeenCalledWith(1);
  });

  it('should end dragging on pointercancel', () => {
    element.dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 1,
        clientX: 100,
      }),
    );

    element.dispatchEvent(
      new PointerEvent('pointercancel', {
        pointerId: 1,
      }),
    );

    expect(animationMock.endDrag).toHaveBeenCalledOnce();
  });

  it('should ignore pointermove when not dragging', () => {
    element.dispatchEvent(
      new PointerEvent('pointermove', {
        pointerId: 1,
        clientX: 150,
      }),
    );

    expect(animationMock.drag).not.toHaveBeenCalled();
  });
});

