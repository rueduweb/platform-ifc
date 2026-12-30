import { TestBed } from '@angular/core/testing';

import { AuthUser } from '../models/auth.model';
import { AuthSession, AuthStorage } from './auth-storage';

describe('AuthStorage', () => {
  let service: AuthStorage;

  const STORAGE_KEY = 'app.auth.session.v1';

  const mockUser: AuthUser = {
    id: 1,
    username: 'testuser',
    email: 'test@example.com',
    role: 'USER',
  };

  const mockSession: AuthSession = {
    user: mockUser,
    accessToken: 'test-access-token',
  };

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({});
    service = TestBed.inject(AuthStorage);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('save', () => {
    it('should save the session in localStorage', () => {
      service.save(mockSession);

      expect(localStorage.getItem(STORAGE_KEY)).toBe(
        JSON.stringify(mockSession),
      );
    });

    it('should save the user and access token', () => {
      service.save(mockSession);

      const storedSession = JSON.parse(
        localStorage.getItem(STORAGE_KEY)!,
      );

      expect(storedSession.user).toEqual(mockUser);
      expect(storedSession.accessToken).toBe('test-access-token');
    });

    it('should not throw when localStorage is unavailable', () => {
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('Storage unavailable');
      });

      expect(() => service.save(mockSession)).not.toThrow();
    });
  });

  describe('load', () => {
    it('should return null when no session exists', () => {
      expect(service.load()).toBeNull();
    });

    it('should return the stored session when it is valid', () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(mockSession));

      expect(service.load()).toEqual(mockSession);
    });

    it('should return null when the stored JSON is invalid', () => {
      localStorage.setItem(STORAGE_KEY, '{invalid-json');

      expect(service.load()).toBeNull();
      expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    });

    it('should clear and return null when the access token is missing', () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          user: mockUser,
        }),
      );

      expect(service.load()).toBeNull();
      expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    });

    it('should clear and return null when the user is missing', () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          accessToken: 'test-token',
        }),
      );

      expect(service.load()).toBeNull();
      expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    });

    it('should clear and return null when the user data is invalid', () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          user: {
            id: 'invalid-id',
            username: 'testuser',
            email: 'test@example.com',
            role: 'USER',
          },
          accessToken: 'test-token',
        }),
      );

      expect(service.load()).toBeNull();
      expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    });

    it('should clear and return null when the access token is empty', () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          user: mockUser,
          accessToken: '',
        }),
      );

      expect(service.load()).toBeNull();
      expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    });

    it('should return null when localStorage access throws an error', () => {
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('Storage unavailable');
      });

      expect(service.load()).toBeNull();
    });
  });

  describe('clear', () => {
    it('should remove the authentication session from localStorage', () => {
      service.save(mockSession);

      service.clear();

      expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    });

    it('should not throw when localStorage removal fails', () => {
      vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
        throw new Error('Storage unavailable');
      });

      expect(() => service.clear()).not.toThrow();
    });
  });
});
