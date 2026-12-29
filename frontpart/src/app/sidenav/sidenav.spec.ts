
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SidenavToggle } from '../shared/interfaces/sidenav-toggle';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { signal } from '@angular/core';
import { Router, RouterLink, provideRouter } from '@angular/router';
import { By } from '@angular/platform-browser';

import { Sidenav } from './sidenav';
import { Auth } from '../features/auth/data/services/auth';

describe('Sidenav', () => {
  let component: Sidenav;
  let fixture: ComponentFixture<Sidenav>;
  let router: Router;

  const authMock = {
    user: signal<{ role: string } | null>(null),
    logout: vi.fn(),
  };

  let toggleSpy: ReturnType<typeof vi.fn<(data: SidenavToggle) => void>>;
  let originalInnerWidth: PropertyDescriptor | undefined;

  const setScreenWidth = (width: number): void => {
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: width,
    });

    window.dispatchEvent(new Event('resize'));
    fixture.detectChanges();
  };

  beforeEach(async () => {
    originalInnerWidth = Object.getOwnPropertyDescriptor(
      window,
      'innerWidth',
    );

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 1024,
    });

    authMock.user.set(null);
    authMock.logout.mockReset();

    await TestBed.configureTestingModule({
      imports: [Sidenav],
      providers: [
        provideRouter([]),
        { provide: Auth, useValue: authMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Sidenav);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);

    toggleSpy = vi.fn();
    component.onToggleSidenav.subscribe(toggleSpy);

    fixture.detectChanges();
  });

  afterEach(() => {
    if (originalInnerWidth) {
      Object.defineProperty(window, 'innerWidth', originalInnerWidth);
    }
  });

  describe('Creation', () => {
    it('should create the component', () => {
      expect(component).toBeTruthy();
    });
  });

  describe('Initial state', () => {
    it('should initialize the screen width with the window width', () => {
      expect(component.screenWidth()).toBe(1024);
    });

    it('should initialize collapsed as false', () => {
      expect(component.collapsed()).toBe(false);
    });

    it('should initialize mobileMenuOpen as false', () => {
      expect(component.mobileMenuOpen()).toBe(false);
    });

    it('should emit the initial sidenav state', () => {
      expect(toggleSpy).toHaveBeenCalledWith({
        screenWidth: 1024,
        collapsed: false,
      });
    });
  });

  describe('Window resize', () => {
    it('should update the screen width when the window is resized', () => {
      setScreenWidth(600);

      expect(component.screenWidth()).toBe(600);
    });

    it('should emit the updated sidenav state after resizing', () => {
      setScreenWidth(600);

      expect(toggleSpy).toHaveBeenLastCalledWith({
        screenWidth: 600,
        collapsed: false,
      });
    });

    it('should close the mobile menu when resizing to desktop', () => {
      setScreenWidth(600);
      component.mobileMenuOpen.set(true);

      setScreenWidth(1024);

      expect(component.mobileMenuOpen()).toBe(false);
    });
  });

  describe('Mobile menu', () => {
    beforeEach(() => {
      setScreenWidth(600);
    });

    it('should open the mobile menu', () => {
      component.toggleMobileMenu();

      expect(component.mobileMenuOpen()).toBe(true);
    });

    it('should close the mobile menu when toggled twice', () => {
      component.toggleMobileMenu();
      component.toggleMobileMenu();

      expect(component.mobileMenuOpen()).toBe(false);
    });

    it('should open the mobile menu when clicking the hamburger button', () => {
      const button = fixture.nativeElement.querySelector(
        '.mobile-menu-button',
      ) as HTMLButtonElement;

      expect(button).toBeTruthy();

      button.click();
      fixture.detectChanges();

      expect(component.mobileMenuOpen()).toBe(true);
      expect(
        fixture.nativeElement.querySelector('.sidenav-overlay'),
      ).toBeTruthy();
    });

    it('should close the mobile menu when clicking the overlay', () => {
      component.mobileMenuOpen.set(true);
      fixture.detectChanges();

      const overlay = fixture.nativeElement.querySelector(
        '.sidenav-overlay',
      ) as HTMLElement;

      expect(overlay).toBeTruthy();

      overlay.click();
      fixture.detectChanges();

      expect(component.mobileMenuOpen()).toBe(false);
    });

    it('should toggle the mobile menu instead of collapsing the sidenav', () => {
      component.toggleCollapse();

      expect(component.mobileMenuOpen()).toBe(true);
      expect(component.collapsed()).toBe(false);
    });

    it('should close the mobile menu with closeSidenav', () => {
      component.mobileMenuOpen.set(true);

      component.closeSidenav();

      expect(component.mobileMenuOpen()).toBe(false);
    });
  });

  describe('Desktop sidenav', () => {
    it('should collapse the sidenav', () => {
      component.toggleCollapse();

      expect(component.collapsed()).toBe(true);
    });

    it('should expand the sidenav when toggled twice', () => {
      component.toggleCollapse();
      component.toggleCollapse();

      expect(component.collapsed()).toBe(false);
    });

    it('should emit the updated state when collapsing', () => {
      component.toggleCollapse();

      expect(toggleSpy).toHaveBeenLastCalledWith({
        screenWidth: 1024,
        collapsed: true,
      });
    });

    it('should expand the sidenav when closeSidenav is called', () => {
      component.collapsed.set(true);

      component.closeSidenav();

      expect(component.collapsed()).toBe(false);
      expect(toggleSpy).toHaveBeenLastCalledWith({
        screenWidth: 1024,
        collapsed: false,
      });
    });

    it('should toggle the sidenav when clicking the logo', () => {
      const logo = fixture.nativeElement.querySelector(
        '.logo',
      ) as HTMLImageElement;

      logo.click();

      expect(component.collapsed()).toBe(true);
    });
  });

  describe('Authentication', () => {
    it('should display the login link when the user is not authenticated', () => {
      component.screenWidth.set(1024);
      authMock.user.set(null);

      fixture.detectChanges();

      const loginLink = fixture.nativeElement.querySelector(
        'a[href="/auth"]',
      ) as HTMLAnchorElement | null;

      expect(loginLink).not.toBeNull();
    });

    it('should display the dashboard link for an admin user', () => {
      component.screenWidth.set(1024);
      authMock.user.set({ role: 'ADMIN' });

      fixture.detectChanges();

      const dashboardLink = fixture.nativeElement.querySelector(
        'a[href="/dashboard"]',
      ) as HTMLAnchorElement | null;

      expect(dashboardLink).not.toBeNull();
    });

    it('should not display the dashboard link for a regular user', () => {
      authMock.user.set({ role: 'USER' });
      fixture.detectChanges();

      const dashboardLink = fixture.nativeElement.querySelector(
        'a[routerLink="/dashboard"]',
      );

      expect(dashboardLink).toBeNull();
    });

    it('should call logout and navigate to home when clicking logout', () => {
      authMock.user.set({ role: 'USER' });
      fixture.detectChanges();

      const navigateSpy = vi.spyOn(router, 'navigate');

      const logoutButton = fixture.nativeElement.querySelector(
        '.sidenav-nav-item button',
      ) as HTMLButtonElement;

      expect(logoutButton).toBeTruthy();

      logoutButton.click();

      expect(authMock.logout).toHaveBeenCalledOnce();
      expect(navigateSpy).toHaveBeenCalledWith(['/home']);
    });
  });
});
