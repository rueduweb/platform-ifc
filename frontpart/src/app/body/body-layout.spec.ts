import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterOutlet } from '@angular/router';

import { BodyLayout } from './body-layout';

describe('BodyLayout', () => {
  let component: BodyLayout;
  let fixture: ComponentFixture<BodyLayout>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BodyLayout],
    }).compileComponents();

    fixture = TestBed.createComponent(BodyLayout);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  describe('Creation', () => {
    it('should create the component', () => {
      expect(component).toBeTruthy();
    });
  });

  describe('Initial state', () => {
    it('should initialize collapsed to false', () => {
      expect(component.collapsed()).toBe(false);
    });

    it('should initialize screenWidth to 0', () => {
      expect(component.screenWidth()).toBe(0);
    });

    it('should return an empty class by default', () => {
      expect(component.getBodyClass()).toBe('');
    });
  });

  describe('getBodyClass', () => {
    it('should return body-trimmed when collapsed is true and screen width is greater than 768', () => {
      fixture.componentRef.setInput('collapsed', true);
      fixture.componentRef.setInput('screenWidth', 1024);

      expect(component.getBodyClass()).toBe('body-trimmed');
    });

    it('should return body-md-screen when collapsed is true and screen width is between 1 and 767', () => {
      fixture.componentRef.setInput('collapsed', true);
      fixture.componentRef.setInput('screenWidth', 767);

      expect(component.getBodyClass()).toBe('body-md-screen');
    });

    it('should return an empty class when collapsed is false on desktop', () => {
      fixture.componentRef.setInput('collapsed', false);
      fixture.componentRef.setInput('screenWidth', 1024);

      expect(component.getBodyClass()).toBe('');
    });

    it('should return an empty class when collapsed is false on mobile', () => {
      fixture.componentRef.setInput('collapsed', false);
      fixture.componentRef.setInput('screenWidth', 500);

      expect(component.getBodyClass()).toBe('');
    });

    it('should return an empty class when screen width is exactly 768', () => {
      fixture.componentRef.setInput('collapsed', true);
      fixture.componentRef.setInput('screenWidth', 768);

      expect(component.getBodyClass()).toBe('');
    });

    it('should return an empty class when screen width is 0', () => {
      fixture.componentRef.setInput('collapsed', true);
      fixture.componentRef.setInput('screenWidth', 0);

      expect(component.getBodyClass()).toBe('');
    });
  });

  describe('Template', () => {
    it('should render the body layout container', () => {
      const container = fixture.nativeElement.querySelector('.body-layout');

      expect(container).not.toBeNull();
    });

    it('should render the body layout content', () => {
      const content = fixture.nativeElement.querySelector(
        '.body-layout-content',
      );

      expect(content).not.toBeNull();
    });

    it('should contain a RouterOutlet', () => {
      const routerOutlet = fixture.debugElement.query(
        (element) => element.providerTokens.includes(RouterOutlet),
      );

      expect(routerOutlet).not.toBeNull();
    });
  });
});
