import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { UserCardComponent } from './user-card';
import { UserModel } from '../../data/models/user.model';

describe('UserCardComponent', () => {
  let fixture: ComponentFixture<UserCardComponent>;
  let component: UserCardComponent;

  let mockUser: UserModel;

  beforeEach(async () => {
    mockUser = {
      id: 1,
      username: 'john doe',
      email: 'john@example.com',
      role: 'USER',
      articles: [],
      createdAt: null,
      updatedAt: null,
    };

    await TestBed.configureTestingModule({
      imports: [UserCardComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(UserCardComponent);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('user', mockUser);
    fixture.detectChanges();
  });

  describe('Creation', () => {
    it('should create the component', () => {
      expect(component).toBeTruthy();
    });
  });

  describe('User information', () => {
    it('should display the username in title case', () => {
      const username = fixture.nativeElement.querySelector(
        '.user-card__username',
      );

      expect(username.textContent.trim()).toBe('John Doe');
    });

    it('should display the user email', () => {
      const email = fixture.nativeElement.querySelector(
        '.user-card__row:nth-child(1) dd',
      );

      expect(email.textContent.trim()).toBe('john@example.com');
    });

    it('should display the user role', () => {
      const role = fixture.nativeElement.querySelector(
        '.user-card__row:nth-child(2) dd',
      );

      expect(role.textContent.trim()).toBe('USER');
    });
  });

  describe('Articles count', () => {
    it('should return zero when articles is an empty array', () => {
      expect(component.articlesCount()).toBe(0);
    });

    it('should return zero when articles is null', () => {
      fixture.componentRef.setInput('user', {
        ...mockUser,
        articles: null,
      });

      fixture.detectChanges();

      expect(component.articlesCount()).toBe(0);
    });

    it('should display the singular article label', () => {
      fixture.componentRef.setInput('user', {
        ...mockUser,
        articles: [{}] as UserModel['articles'],
      });

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain('1 article');
    });

    it('should display the plural article label', () => {
      fixture.componentRef.setInput('user', {
        ...mockUser,
        articles: [{}, {}] as UserModel['articles'],
      });

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain('2 articles');
    });

    it('should display the no article label', () => {
      expect(fixture.nativeElement.textContent).toContain(
        'Aucun article',
      );
    });
  });

  describe('Dates', () => {
    it('should display the fallback text when createdAt is null', () => {
      expect(fixture.nativeElement.textContent).toContain('createdAt');
    });

    it('should display the fallback text when updatedAt is null', () => {
      expect(fixture.nativeElement.textContent).toContain('updatedAt');
    });
  });

  describe('Edit action', () => {
    it('should emit the user when the edit button is clicked', () => {
      const emitSpy = vi.fn();

      component.edit.subscribe(emitSpy);

      const button = fixture.nativeElement.querySelector(
        '.user-card__action--edit',
      ) as HTMLButtonElement;

      button.click();

      expect(emitSpy).toHaveBeenCalledOnce();
      expect(emitSpy).toHaveBeenCalledWith(mockUser);
    });
  });

  describe('Remove action', () => {
    it('should emit the user when the delete button is clicked', () => {
      const emitSpy = vi.fn();

      component.remove.subscribe(emitSpy);

      const button = fixture.nativeElement.querySelector(
        '.user-card__action--delete',
      ) as HTMLButtonElement;

      button.click();

      expect(emitSpy).toHaveBeenCalledOnce();
      expect(emitSpy).toHaveBeenCalledWith(mockUser);
    });
  });
});
