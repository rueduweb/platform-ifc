import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, it, expect, beforeEach } from 'vitest';
import { By } from '@angular/platform-browser';
import { BodyLayout } from './body/body-layout';

import { App } from './app';
import { SidenavToggle } from './shared/interfaces/sidenav-toggle';

describe('App', () => {
  let fixture: ComponentFixture<App>;
  let component: App;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(App);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  describe('Creation', () => {
    it('should create the application', () => {
      expect(component).toBeTruthy();
    });
  });

  describe('Initial state', () => {
    it('should initialize the sidenav as expanded', () => {
      expect(component['isSideNavCollapsed']()).toBe(false);
    });

    it('should initialize the screen width with the window width', () => {
      expect(component['screenWidth']()).toBe(window.innerWidth);
    });
  });

  describe('Template rendering', () => {
    it('should render the sidenav component', () => {
      const sidenav = fixture.nativeElement.querySelector('app-sidenav');

      expect(sidenav).toBeTruthy();
    });

    it('should render the body layout component', () => {
      const bodyLayout = fixture.nativeElement.querySelector(
        'app-body-layout',
      );

      expect(bodyLayout).toBeTruthy();
    });

    it('should not apply the sidenav-expanded class initially', () => {
      const layout = fixture.nativeElement.querySelector('.app-layout');

      expect(layout.classList.contains('sidenav-expanded')).toBe(false);
    });
  });

  describe('Sidenav toggle', () => {
    it('should update the collapsed state', () => {
      const data: SidenavToggle = {
        collapsed: true,
        screenWidth: 1024,
      };

      component.onToggleSideNav(data);

      expect(component['isSideNavCollapsed']()).toBe(true);
    });

    it('should update the screen width', () => {
      const data: SidenavToggle = {
        collapsed: true,
        screenWidth: 1024,
      };

      component.onToggleSideNav(data);

      expect(component['screenWidth']()).toBe(1024);
    });

    it('should update both states when the sidenav is expanded', () => {
      const data: SidenavToggle = {
        collapsed: false,
        screenWidth: 1920,
      };

      component.onToggleSideNav(data);

      expect(component['isSideNavCollapsed']()).toBe(false);
      expect(component['screenWidth']()).toBe(1920);
    });

    it('should update the CSS class when the sidenav is collapsed', () => {
      component.onToggleSideNav({
        collapsed: true,
        screenWidth: 1024,
      });

      fixture.detectChanges();

      const layout = fixture.nativeElement.querySelector('.app-layout');

      expect(layout.classList.contains('sidenav-expanded')).toBe(true);
    });

    it('should update the body layout inputs', () => {
      component.onToggleSideNav({
        screenWidth: 1024,
        collapsed: true,
      });

      fixture.detectChanges();

      const bodyLayout = fixture.debugElement.query(
        By.directive(BodyLayout),
      );

      expect(bodyLayout).toBeTruthy();

      const bodyLayoutComponent = bodyLayout.componentInstance as BodyLayout;

      expect(bodyLayoutComponent.collapsed()).toBe(true);
      expect(bodyLayoutComponent.screenWidth()).toBe(1024);
    });
  });
});
