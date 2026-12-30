import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError, Subject } from 'rxjs';

import {
  AuthUser,
  SigninRequest,
  SigninResponse,
  SignupRequest,
  SignupResponse,
} from '../models/auth.model';

import { AuthApi } from '../services/auth-api';
import { AuthStorage, AuthSession } from '../services/auth-storage';
import { Auth } from './auth';

describe('Auth', () => {
  let service: Auth;

  const mockUser: AuthUser = {
    id: 1,
    username: 'testuser',
    email: 'test@example.com',
    role: 'USER',
  };

  const mockAdmin: AuthUser = {
    id: 2,
    username: 'admin',
    email: 'admin@example.com',
    role: 'ADMIN',
  };

  const mockSession: AuthSession = {
    user: mockUser,
    accessToken: 'test-access-token',
  };

  const signupRequest: SignupRequest = {
    username: 'testuser',
    email: 'test@example.com',
    password: 'Password123!',
  };

  const signinRequest: SigninRequest = {
    email: 'test@example.com',
    password: 'Password123!',
  };

  const signupResponse: SignupResponse = {
    user: {
      id: 1,
      username: 'testuser',
      email: 'test@example.com',
    },
    access_token: 'signup-token',
  };

  const signinResponse: SigninResponse = {
    user: mockUser,
    access_token: 'signin-token',
  };

  const authApiMock = {
    signup: vi.fn(),
    signin: vi.fn(),
  };

  const authStorageMock = {
    load: vi.fn(),
    save: vi.fn(),
    clear: vi.fn(),
  };

  beforeEach(() => {
    authApiMock.signup.mockReset();
    authApiMock.signin.mockReset();

    authStorageMock.load.mockReset();
    authStorageMock.save.mockReset();
    authStorageMock.clear.mockReset();

    authStorageMock.load.mockReturnValue(null);
    authApiMock.signup.mockReturnValue(of(signupResponse));
    authApiMock.signin.mockReturnValue(of(signinResponse));

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthApi, useValue: authApiMock },
        { provide: AuthStorage, useValue: authStorageMock },
      ],
    });

    service = TestBed.inject(Auth);
  });

  describe('initialization', () => {
    it('should be created', () => {
      expect(service).toBeTruthy();
    });

    it('should initialize with an empty authentication state', () => {
      expect(service.user()).toBeNull();
      expect(service.accessToken()).toBeNull();
      expect(service.loading()).toBe(false);
      expect(service.error()).toBeNull();
      expect(service.authenticated()).toBe(false);
      expect(service.isAdmin()).toBe(false);
    });

    it('should restore the authentication session from storage', () => {
      authStorageMock.load.mockReturnValue(mockSession);

      TestBed.resetTestingModule();

      TestBed.configureTestingModule({
        providers: [
          { provide: AuthApi, useValue: authApiMock },
          { provide: AuthStorage, useValue: authStorageMock },
        ],
      });

      const restoredService = TestBed.inject(Auth);

      expect(restoredService.user()).toEqual(mockUser);
      expect(restoredService.accessToken()).toBe('test-access-token');
      expect(restoredService.authenticated()).toBe(true);
    });

    it('should restore the administrator role from storage', () => {
      authStorageMock.load.mockReturnValue({
        user: mockAdmin,
        accessToken: 'admin-token',
      });

      TestBed.resetTestingModule();

      TestBed.configureTestingModule({
        providers: [
          { provide: AuthApi, useValue: authApiMock },
          { provide: AuthStorage, useValue: authStorageMock },
        ],
      });

      const restoredService = TestBed.inject(Auth);

      expect(restoredService.isAdmin()).toBe(true);
    });
  });

  describe('computed signals', () => {
    it('should return authenticated false when there is no access token', () => {
      expect(service.authenticated()).toBe(false);
    });

    it('should return isAdmin false when there is no authenticated user', () => {
      expect(service.isAdmin()).toBe(false);
    });
  });

  describe('signup', () => {
    it('should call the AuthApi signup method', async () => {
      await service.signup(signupRequest);

      expect(authApiMock.signup).toHaveBeenCalledWith(signupRequest);
      expect(authApiMock.signup).toHaveBeenCalledOnce();
    });

    it('should return true when signup succeeds', async () => {
      const result = await service.signup(signupRequest);

      expect(result).toBe(true);
    });

    it('should authenticate the user after successful signup', async () => {
      await service.signup(signupRequest);

      expect(service.user()).toEqual({
        ...signupResponse.user,
        role: 'USER',
      });

      expect(service.accessToken()).toBe('signup-token');
      expect(service.authenticated()).toBe(true);
    });

    it('should always assign the USER role after signup', async () => {
      await service.signup(signupRequest);

      expect(service.user()?.role).toBe('USER');
    });

    it('should save the authentication session after signup', async () => {
      await service.signup(signupRequest);

      expect(authStorageMock.save).toHaveBeenCalledWith({
        user: {
          ...signupResponse.user,
          role: 'USER',
        },
        accessToken: 'signup-token',
      });
    });

    it('should return false when signup fails', async () => {
      authApiMock.signup.mockReturnValue(
        throwError(() => new Error('Signup failed')),
      );

      const result = await service.signup(signupRequest);

      expect(result).toBe(false);
      expect(service.authenticated()).toBe(false);
      expect(service.error()).toBe('Signup failed');
    });
  });

  describe('signin', () => {
    it('should call the AuthApi signin method', async () => {
      await service.signin(signinRequest);

      expect(authApiMock.signin).toHaveBeenCalledWith(signinRequest);
      expect(authApiMock.signin).toHaveBeenCalledOnce();
    });

    it('should return true when signin succeeds', async () => {
      const result = await service.signin(signinRequest);

      expect(result).toBe(true);
    });

    it('should authenticate the user after successful signin', async () => {
      const result = await service.signin(signinRequest);

      expect(result).toBe(true);
      expect(service.user()).toEqual(mockUser);
      expect(service.accessToken()).toBe('signin-token');
      expect(service.authenticated()).toBe(true);
    });

    it('should identify an authenticated administrator', async () => {
      authApiMock.signin.mockReturnValue(
        of({
          user: mockAdmin,
          access_token: 'admin-token',
        } satisfies SigninResponse),
      );

      await service.signin(signinRequest);

      expect(service.isAdmin()).toBe(true);
    });

    it('should save the session after successful signin', async () => {
      await service.signin(signinRequest);

      expect(authStorageMock.save).toHaveBeenCalledWith({
        user: mockUser,
        accessToken: 'signin-token',
      });
    });

    it('should return false when signin fails', async () => {
      authApiMock.signin.mockReturnValue(
        throwError(() => new Error('Signin failed')),
      );

      const result = await service.signin(signinRequest);

      expect(result).toBe(false);
      expect(service.authenticated()).toBe(false);
      expect(service.error()).toBe('Signin failed');
    });
  });

  describe('logout', () => {
    it('should clear the stored authentication session', () => {
      service.logout();

      expect(authStorageMock.clear).toHaveBeenCalledOnce();
    });

    it('should reset the authentication state', async () => {
      await service.signin(signinRequest);

      service.logout();

      expect(service.user()).toBeNull();
      expect(service.accessToken()).toBeNull();
      expect(service.loading()).toBe(false);
      expect(service.error()).toBeNull();
      expect(service.authenticated()).toBe(false);
      expect(service.isAdmin()).toBe(false);
    });
  });

  describe('clearError', () => {
    it('should clear the current authentication error', async () => {
      authApiMock.signin.mockReturnValue(
        throwError(() => new Error('Invalid credentials')),
      );

      await service.signin(signinRequest);

      expect(service.error()).toBe('Invalid credentials');

      service.clearError();

      expect(service.error()).toBeNull();
    });
  });

  describe('loading state', () => {
    it('should set loading to true while a request is pending', async () => {
      const pendingRequest = new Subject<SigninResponse>();

      authApiMock.signin.mockReturnValue(pendingRequest.asObservable());

      const signinPromise = service.signin(signinRequest);

      expect(service.loading()).toBe(true);

      pendingRequest.next(signinResponse);
      pendingRequest.complete();

      await signinPromise;

      expect(service.loading()).toBe(false);
    });

    it('should reset loading to false after a request fails', async () => {
      authApiMock.signin.mockReturnValue(
        throwError(() => new Error('Request failed')),
      );

      await service.signin(signinRequest);

      expect(service.loading()).toBe(false);
    });
  });

  describe('HTTP error handling', () => {
    it('should return the backend message when it is a string', async () => {
      authApiMock.signin.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 400,
              error: { message: 'Email invalide.' },
            }),
        ),
      );

      await service.signin(signinRequest);

      expect(service.error()).toBe('Email invalide.');
    });

    it('should join backend validation messages when message is an array', async () => {
      authApiMock.signin.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 400,
              error: {
                message: [
                  'Email invalide.',
                  'Mot de passe obligatoire.',
                ],
              },
            }),
        ),
      );

      await service.signin(signinRequest);

      expect(service.error()).toBe(
        'Email invalide. Mot de passe obligatoire.',
      );
    });

    it('should return the backend error field when message is unavailable', async () => {
      authApiMock.signin.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 400,
              error: { error: 'Bad request' },
            }),
        ),
      );

      await service.signin(signinRequest);

      expect(service.error()).toBe('Bad request');
    });

    it('should return the default message for HTTP 401', async () => {
      authApiMock.signin.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 401,
              error: {},
            }),
        ),
      );

      await service.signin(signinRequest);

      expect(service.error()).toBe(
        'Email ou mot de passe incorrect.',
      );
    });

    it('should return the default message for HTTP 409', async () => {
      authApiMock.signup.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 409,
              error: {},
            }),
        ),
      );

      await service.signup(signupRequest);

      expect(service.error()).toBe('Ce compte existe déjà.');
    });

    it('should return the default message when the server is inaccessible', async () => {
      authApiMock.signin.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 0,
              error: {},
            }),
        ),
      );

      await service.signin(signinRequest);

      expect(service.error()).toBe('Le serveur est inaccessible.');
    });

    it('should return the server status message for other HTTP errors', async () => {
      authApiMock.signin.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 500,
              error: {},
            }),
        ),
      );

      await service.signin(signinRequest);

      expect(service.error()).toBe('Erreur serveur (500).');
    });

    it('should return the JavaScript error message for a standard Error', async () => {
      authApiMock.signin.mockReturnValue(
        throwError(() => new Error('Unexpected error')),
      );

      await service.signin(signinRequest);

      expect(service.error()).toBe('Unexpected error');
    });

    it('should return a generic message for an unknown error', async () => {
      authApiMock.signin.mockReturnValue(
        throwError(() => 'unknown error'),
      );

      await service.signin(signinRequest);

      expect(service.error()).toBe('Une erreur est survenue.');
    });
  });
});

