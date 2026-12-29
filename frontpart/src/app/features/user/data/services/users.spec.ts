import { TestBed } from '@angular/core/testing';
import { of, throwError, Subject } from 'rxjs';

import { Users } from './users';
import { UsersApi } from '../services/users-api';

import {
  CreateUserRequest,
  CurrentUser,
  DeleteUserResponse,
  UpdateCurrentUserRequest,
  UpdateUserRequest,
  UserModel,
} from '../models/user.model';

describe('Users', () => {
  let service: Users;
  let usersApiMock: {
    getUsers: ReturnType<typeof vi.fn>;
    getUser: ReturnType<typeof vi.fn>;
    getCurrentUser: ReturnType<typeof vi.fn>;
    createUser: ReturnType<typeof vi.fn>;
    updateCurrentUser: ReturnType<typeof vi.fn>;
    updateUser: ReturnType<typeof vi.fn>;
    deleteUser: ReturnType<typeof vi.fn>;
  };

  const userMock: UserModel = {
    id: 1,
    username: 'testuser',
    email: 'test@example.com',
    role: 'USER',
    articles: null,
    createdAt: '2026-01-01T10:00:00.000Z',
    updatedAt: null,
  };

  const secondUserMock: UserModel = {
    id: 2,
    username: 'seconduser',
    email: 'second@example.com',
    role: 'ADMIN',
    articles: null,
    createdAt: '2026-01-02T10:00:00.000Z',
    updatedAt: null,
  };

  const currentUserMock: CurrentUser = {
    id: 1,
    username: 'testuser',
    email: 'test@example.com',
    role: 'USER',
    articles: null,
  };

  const deleteResponseMock: DeleteUserResponse = {
    message: 'Utilisateur supprimé',
    deletedUserId: 1,
    transferredArticlesToUserId: 2,
    transferredArticlesCount: 3,
  };

  beforeEach(() => {
    usersApiMock = {
      getUsers: vi.fn().mockReturnValue(of([])),
      getUser: vi.fn().mockReturnValue(of(userMock)),
      getCurrentUser: vi.fn().mockReturnValue(of(currentUserMock)),
      createUser: vi.fn().mockReturnValue(of(userMock)),
      updateCurrentUser: vi.fn().mockReturnValue(of(currentUserMock)),
      updateUser: vi.fn().mockReturnValue(of(userMock)),
      deleteUser: vi.fn().mockReturnValue(of(deleteResponseMock)),
    };

    TestBed.configureTestingModule({
      providers: [
        Users,
        {
          provide: UsersApi,
          useValue: usersApiMock,
        },
      ],
    });

    service = TestBed.inject(Users);
  });

  describe('Initial state', () => {
    it('should be created', () => {
      expect(service).toBeTruthy();
    });

    it('should initialize users with an empty array', () => {
      expect(service.users()).toEqual([]);
    });

    it('should initialize currentUser with null', () => {
      expect(service.currentUser()).toBeNull();
    });

    it('should initialize loading to false', () => {
      expect(service.loading()).toBe(false);
    });

    it('should initialize error with null', () => {
      expect(service.error()).toBeNull();
    });
  });

  describe('loadUsers', () => {
    it('should load users from the API', async () => {
      usersApiMock.getUsers.mockReturnValue(of([
        userMock,
        secondUserMock,
      ]));

      await service.loadUsers();

      expect(usersApiMock.getUsers).toHaveBeenCalledOnce();
      expect(service.users()).toEqual([
        userMock,
        secondUserMock,
      ]);
    });

    it('should keep the current users when the API returns an error', async () => {
      usersApiMock.getUsers.mockReturnValue(
        throwError(() => new Error('Erreur serveur')),
      );

      await service.loadUsers();

      expect(service.users()).toEqual([]);
      expect(service.error()).toBe('Erreur serveur');
    });

    it('should reset the loading state after completion', async () => {
      await service.loadUsers();

      expect(service.loading()).toBe(false);
    });
  });

  describe('getUser', () => {
    it('should request the user with the specified id', async () => {
      const result = await service.getUser(1);

      expect(usersApiMock.getUser).toHaveBeenCalledWith(1);
      expect(result).toEqual(userMock);
    });

    it('should return null when the API request fails', async () => {
      usersApiMock.getUser.mockReturnValue(
        throwError(() => new Error('Utilisateur introuvable')),
      );

      const result = await service.getUser(999);

      expect(result).toBeNull();
      expect(service.error()).toBe('Utilisateur introuvable');
    });

    it('should not modify the users collection', async () => {
      await service.getUser(1);

      expect(service.users()).toEqual([]);
    });
  });

  describe('createUser', () => {
    const createRequest: CreateUserRequest = {
      username: 'newuser',
      email: 'newuser@example.com',
      password: 'Password123!',
      role: 'USER',
    };

    it('should send the creation request to the API', async () => {
      await service.createUser(createRequest);

      expect(usersApiMock.createUser).toHaveBeenCalledWith(createRequest);
    });

    it('should add the created user to the collection', async () => {
      const result = await service.createUser(createRequest);

      expect(result).toEqual(userMock);
      expect(service.users()).toEqual([userMock]);
    });

    it('should append the created user without removing existing users', async () => {
      usersApiMock.getUsers.mockReturnValue(of([secondUserMock]));
      await service.loadUsers();

      await service.createUser(createRequest);

      expect(service.users()).toEqual([
        secondUserMock,
        userMock,
      ]);
    });

    it('should return null and not modify the collection when creation fails', async () => {
      usersApiMock.createUser.mockReturnValue(
        throwError(() => new Error('Création impossible')),
      );

      const result = await service.createUser(createRequest);

      expect(result).toBeNull();
      expect(service.users()).toEqual([]);
      expect(service.error()).toBe('Création impossible');
    });
  });

  describe('updateUser', () => {
    const updateRequest: UpdateUserRequest = {
      username: 'updateduser',
      role: 'ADMIN',
    };

    const updatedUserMock: UserModel = {
      ...userMock,
      username: 'updateduser',
      role: 'ADMIN',
    };

    beforeEach(async () => {
      usersApiMock.getUsers.mockReturnValue(of([
        userMock,
        secondUserMock,
      ]));

      await service.loadUsers();
    });

    it('should send the update request to the API', async () => {
      await service.updateUser(1, updateRequest);

      expect(usersApiMock.updateUser).toHaveBeenCalledWith(
        1,
        updateRequest,
      );
    });

    it('should replace the corresponding user in the collection', async () => {
      usersApiMock.updateUser.mockReturnValue(of(updatedUserMock));

      const result = await service.updateUser(1, updateRequest);

      expect(result).toEqual(updatedUserMock);
      expect(service.users()).toEqual([
        updatedUserMock,
        secondUserMock,
      ]);
    });

    it('should preserve other users in the collection', async () => {
      usersApiMock.updateUser.mockReturnValue(of(updatedUserMock));

      await service.updateUser(1, updateRequest);

      expect(service.users()).toContain(secondUserMock);
    });

    it('should return null and keep the collection unchanged when update fails', async () => {
      usersApiMock.updateUser.mockReturnValue(
        throwError(() => new Error('Modification impossible')),
      );

      const result = await service.updateUser(1, updateRequest);

      expect(result).toBeNull();
      expect(service.users()).toEqual([
        userMock,
        secondUserMock,
      ]);
      expect(service.error()).toBe('Modification impossible');
    });
  });

  describe('deleteUser', () => {
    beforeEach(async () => {
      usersApiMock.getUsers.mockReturnValue(of([
        userMock,
        secondUserMock,
      ]));

      await service.loadUsers();
    });

    it('should send the user id and target user id to the API', async () => {
      await service.deleteUser(1, 2);

      expect(usersApiMock.deleteUser).toHaveBeenCalledWith(1, 2);
    });

    it('should remove the deleted user from the collection', async () => {
      const result = await service.deleteUser(1, 2);

      expect(result).toEqual(deleteResponseMock);
      expect(service.users()).toEqual([secondUserMock]);
    });

    it('should preserve users that were not deleted', async () => {
      await service.deleteUser(1, 2);

      expect(service.users()).toContain(secondUserMock);
    });

    it('should return null and keep the collection unchanged when deletion fails', async () => {
      usersApiMock.deleteUser.mockReturnValue(
        throwError(() => new Error('Suppression impossible')),
      );

      const result = await service.deleteUser(1, 2);

      expect(result).toBeNull();
      expect(service.users()).toEqual([
        userMock,
        secondUserMock,
      ]);
      expect(service.error()).toBe('Suppression impossible');
    });
  });

  describe('loadCurrentUser', () => {
    it('should load the current user from the API', async () => {
      await service.loadCurrentUser();

      expect(usersApiMock.getCurrentUser).toHaveBeenCalledOnce();
      expect(service.currentUser()).toEqual(currentUserMock);
    });

    it('should keep currentUser unchanged when the API request fails', async () => {
      usersApiMock.getCurrentUser.mockReturnValue(
        throwError(() => new Error('Chargement impossible')),
      );

      await service.loadCurrentUser();

      expect(service.currentUser()).toBeNull();
      expect(service.error()).toBe('Chargement impossible');
    });
  });

  describe('updateCurrentUser', () => {
    const updateRequest: UpdateCurrentUserRequest = {
      username: 'updateduser',
      email: 'updated@example.com',
    };

    const updatedCurrentUserMock: CurrentUser = {
      ...currentUserMock,
      username: 'updateduser',
      email: 'updated@example.com',
    };

    it('should send the update request to the API', async () => {
      await service.updateCurrentUser(updateRequest);

      expect(usersApiMock.updateCurrentUser).toHaveBeenCalledWith(
        updateRequest,
      );
    });

    it('should update the current user state', async () => {
      usersApiMock.updateCurrentUser.mockReturnValue(
        of(updatedCurrentUserMock),
      );

      const result = await service.updateCurrentUser(updateRequest);

      expect(result).toEqual(updatedCurrentUserMock);
      expect(service.currentUser()).toEqual(updatedCurrentUserMock);
    });

    it('should return null and preserve currentUser when update fails', async () => {
      await service.loadCurrentUser();

      usersApiMock.updateCurrentUser.mockReturnValue(
        throwError(() => new Error('Modification impossible')),
      );

      const result = await service.updateCurrentUser(updateRequest);

      expect(result).toBeNull();
      expect(service.currentUser()).toEqual(currentUserMock);
      expect(service.error()).toBe('Modification impossible');
    });
  });

  describe('Request state management', () => {
    it('should set loading to true while a request is pending', async () => {
      const response$ = new Subject<UserModel[]>();
      usersApiMock.getUsers.mockReturnValue(response$.asObservable());

      const promise = service.loadUsers();

      expect(service.loading()).toBe(true);

      response$.next([userMock]);
      response$.complete();

      await promise;

      expect(service.loading()).toBe(false);
    });

    it('should clear the previous error when starting a new request', async () => {
      usersApiMock.getUsers.mockReturnValue(
        throwError(() => new Error('Première erreur')),
      );

      await service.loadUsers();

      expect(service.error()).toBe('Première erreur');

      usersApiMock.getUsers.mockReturnValue(of([userMock]));

      await service.loadUsers();

      expect(service.error()).toBeNull();
    });

    it('should set loading to false when a request fails', async () => {
      usersApiMock.getUsers.mockReturnValue(
        throwError(() => new Error('Erreur serveur')),
      );

      await service.loadUsers();

      expect(service.loading()).toBe(false);
    });

    it('should use the default error message for a non-Error exception', async () => {
      usersApiMock.getUsers.mockReturnValue(
        throwError(() => 'Erreur inconnue'),
      );

      await service.loadUsers();

      expect(service.error()).toBe('Une erreur est survenue.');
    });
  });
});
