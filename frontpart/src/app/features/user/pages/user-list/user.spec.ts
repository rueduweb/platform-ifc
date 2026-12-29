import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';

import { User } from './user';
import { Users } from '../../data/services/users';
import { Auth } from '../../../auth/data/services/auth';

import {
  UserModel,
  CurrentUser,
  DeleteUserResponse,
} from '../../data/models/user.model';

describe('User', () => {
  let component: User;
  let fixture: ComponentFixture<User>;

  let usersStoreMock: {
    users: ReturnType<typeof signal<UserModel[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    error: ReturnType<typeof signal<string | null>>;
    loadUsers: ReturnType<typeof vi.fn>;
    deleteUser: ReturnType<typeof vi.fn>;
    updateUser: ReturnType<typeof vi.fn>;
  };

  let authMock: {
    user: ReturnType<typeof signal<CurrentUser | null>>;
  };

  const adminUser: CurrentUser = {
    id: 99,
    username: 'admin',
    email: 'admin@example.com',
    role: 'ADMIN',
    articles: null,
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
    role: 'USER',
    articles: null,
    createdAt: '2026-01-02T10:00:00.000Z',
    updatedAt: null,
  };

  const adminUserMock: UserModel = {
    id: 3,
    username: 'anotheradmin',
    email: 'anotheradmin@example.com',
    role: 'ADMIN',
    articles: null,
    createdAt: '2026-01-03T10:00:00.000Z',
    updatedAt: null,
  };

  const deleteResponseMock: DeleteUserResponse = {
    message: 'Utilisateur supprimé',
    deletedUserId: 1,
    transferredArticlesToUserId: 2,
    transferredArticlesCount: 3,
  };

  beforeEach(async () => {
    usersStoreMock = {
      users: signal<UserModel[]>([
        userMock,
        secondUserMock,
        adminUserMock,
      ]),
      loading: signal(false),
      error: signal<string | null>(null),
      loadUsers: vi.fn().mockResolvedValue(undefined),
      deleteUser: vi.fn().mockResolvedValue(deleteResponseMock),
      updateUser: vi.fn().mockResolvedValue(userMock),
    };

    authMock = {
      user: signal<CurrentUser | null>(adminUser),
    };

    await TestBed.configureTestingModule({
      imports: [User],
      providers: [
        {
          provide: Users,
          useValue: usersStoreMock,
        },
        {
          provide: Auth,
          useValue: authMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(User);
    component = fixture.componentInstance;

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // --------------------------------------------------
  // CREATION ET INITIALISATION
  // --------------------------------------------------

  describe('Creation and initialization', () => {
    it('should create the component', () => {
      expect(component).toBeTruthy();
    });

    it('should load users on initialization', () => {
      expect(usersStoreMock.loadUsers).toHaveBeenCalledOnce();
    });

    it('should expose the users from the store', () => {
      expect(component.users()).toEqual([
        userMock,
        secondUserMock,
        adminUserMock,
      ]);
    });

    it('should expose the loading state from the store', () => {
      usersStoreMock.loading.set(true);

      expect(component.loading()).toBe(true);
    });

    it('should expose the error state from the store', () => {
      usersStoreMock.error.set('Erreur serveur');

      expect(component.error()).toBe('Erreur serveur');
    });

    it('should reload users when loadUsers is called', async () => {
      await component.loadUsers();

      expect(usersStoreMock.loadUsers).toHaveBeenCalledTimes(2);
    });
  });

  // --------------------------------------------------
  // AFFICHAGE ET DROITS
  // --------------------------------------------------

  describe('Template and authorization', () => {
    it('should display the user list for an ADMIN', () => {
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain(
        'Liste des utilisateurs',
      );
    });

    it('should display user cards for each user', () => {
      const cards = fixture.nativeElement.querySelectorAll('app-user-card');

      expect(cards.length).toBe(3);
    });

    it('should display the empty state when there are no users', () => {
      usersStoreMock.users.set([]);

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain(
        'Aucun utilisateur',
      );
    });

    it('should display the loading placeholders when loading without users', () => {
      usersStoreMock.users.set([]);
      usersStoreMock.loading.set(true);

      fixture.detectChanges();

      const placeholders = fixture.nativeElement.querySelectorAll(
        '.animate-pulse',
      );

      expect(placeholders.length).toBe(6);
    });

    it('should display the error message when the store has an error', () => {
      usersStoreMock.error.set('Erreur de chargement');

      fixture.detectChanges();

      const alert = fixture.nativeElement.querySelector('[role="alert"]');

      expect(alert).not.toBeNull();
      expect(alert.textContent).toContain('Erreur de chargement');
    });

    it('should reload users when clicking retry', async () => {
      usersStoreMock.error.set('Erreur de chargement');

      fixture.detectChanges();

      const retryButton = fixture.nativeElement.querySelector(
        'button',
      ) as HTMLButtonElement | null;

      expect(retryButton).toBeTruthy();

      retryButton!.click();

      await fixture.whenStable();

      expect(usersStoreMock.loadUsers).toHaveBeenCalledTimes(2);
    });

    it('should not display the user list for a non-admin', () => {
      authMock.user.set({
        ...adminUser,
        role: 'USER',
      });

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).not.toContain(
        'Liste des utilisateurs',
      );

      expect(
        fixture.nativeElement.querySelector('app-user-card'),
      ).toBeNull();
    });

    it('should not display the user list when no user is authenticated', () => {
      authMock.user.set(null);

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('app-user-card'),
      ).toBeNull();
    });
  });

  // --------------------------------------------------
  // SUPPRESSION : OUVERTURE ET DESTINATAIRES
  // --------------------------------------------------

  describe('Delete modal', () => {
    it('should open the delete modal for the selected user', () => {
      (component as any).onDeleteUser(userMock);

      fixture.detectChanges();

      const modal = fixture.nativeElement.querySelector(
        '[role="dialog"]',
      );

      expect(modal).not.toBeNull();
      expect(modal.textContent).toContain('testuser');
    });

    it('should reset the selected target when opening the modal', () => {
      (component as any).onTargetChange('2');
      (component as any).onDeleteUser(userMock);

      expect((component as any).targetUserId()).toBeNull();
    });

    it('should reset the deletion error when opening the modal', () => {
      (component as any).deleteError.set('Ancienne erreur');

      (component as any).onDeleteUser(userMock);

      expect((component as any).deleteError()).toBeNull();
    });

    it('should only display USER accounts as possible targets', () => {
      (component as any).onDeleteUser(userMock);

      fixture.detectChanges();

      const options = Array.from(
        fixture.nativeElement.querySelectorAll(
          '#targetUser option',
        ),
      ).map((option: any) => option.value);

      expect(options).toContain('2');
      expect(options).not.toContain('1');
      expect(options).not.toContain('3');
    });

    it('should update the target user id when selecting a target', () => {
      (component as any).onTargetChange('2');

      expect((component as any).targetUserId()).toBe(2);
    });

    it('should reset the target user id when the selection is empty', () => {
      (component as any).onTargetChange('2');
      (component as any).onTargetChange('');

      expect((component as any).targetUserId()).toBeNull();
    });

    it('should close the delete modal when clicking cancel', () => {
      (component as any).onDeleteUser(userMock);

      fixture.detectChanges();

      const cancelButtons = Array.from(
  fixture.nativeElement.querySelectorAll('button'),
) as HTMLButtonElement[];

      const cancelButton = cancelButtons.find(
        button => button.textContent?.includes('Annuler'),
      );

      expect(cancelButton).toBeTruthy();
      cancelButton?.click();

      fixture.detectChanges();

      cancelButton!.click();

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('[role="dialog"]'),
      ).toBeNull();
    });

    it('should reset the deletion state when closing the modal', () => {
      (component as any).onDeleteUser(userMock);
      (component as any).onTargetChange('2');
      (component as any).deleteError.set('Erreur');

      (component as any).onCloseDeleteModal();

      expect((component as any).userToDelete()).toBeNull();
      expect((component as any).targetUserId()).toBeNull();
      expect((component as any).deleteError()).toBeNull();
    });

    it('should not close the modal while deletion is in progress', () => {
      (component as any).onDeleteUser(userMock);
      (component as any).deleting.set(true);

      (component as any).onCloseDeleteModal();

      expect((component as any).userToDelete()).toEqual(userMock);
    });
  });

  // --------------------------------------------------
  // SUPPRESSION : VALIDATION ET EXECUTION
  // --------------------------------------------------

  describe('Delete validation', () => {
    it('should display an error when no target is selected', async () => {
      (component as any).onDeleteUser(userMock);

      await component.confirmDeleteUser();

      expect((component as any).deleteError()).toBe(
        'Veuillez sélectionner un utilisateur destinataire.',
      );

      expect(usersStoreMock.deleteUser).not.toHaveBeenCalled();
    });

    it('should reject an invalid target id', async () => {
      (component as any).onDeleteUser(userMock);
      (component as any).targetUserId.set(0);

      await component.confirmDeleteUser();

      expect((component as any).deleteError()).toBe(
        'Destinataire invalide.',
      );

      expect(usersStoreMock.deleteUser).not.toHaveBeenCalled();
    });

    it('should reject a non-integer target id', async () => {
      (component as any).onDeleteUser(userMock);
      (component as any).targetUserId.set(2.5);

      await component.confirmDeleteUser();

      expect((component as any).deleteError()).toBe(
        'Destinataire invalide.',
      );

      expect(usersStoreMock.deleteUser).not.toHaveBeenCalled();
    });

    it('should reject the user as their own target', async () => {
      (component as any).onDeleteUser(userMock);
      (component as any).targetUserId.set(1);

      await component.confirmDeleteUser();

      expect((component as any).deleteError()).toBe(
        'Un utilisateur ne peut pas recevoir ses propres articles.',
      );

      expect(usersStoreMock.deleteUser).not.toHaveBeenCalled();
    });

    it('should reject an ADMIN as a target', async () => {
      (component as any).onDeleteUser(userMock);
      (component as any).targetUserId.set(3);

      await component.confirmDeleteUser();

      expect((component as any).deleteError()).toBe(
        'L’utilisateur destinataire est introuvable ou invalide.',
      );

      expect(usersStoreMock.deleteUser).not.toHaveBeenCalled();
    });

    it('should reject a target that does not exist', async () => {
      (component as any).onDeleteUser(userMock);
      (component as any).targetUserId.set(999);

      await component.confirmDeleteUser();

      expect((component as any).deleteError()).toBe(
        'L’utilisateur destinataire est introuvable ou invalide.',
      );

      expect(usersStoreMock.deleteUser).not.toHaveBeenCalled();
    });
  });

  describe('Delete execution', () => {
    it('should call deleteUser with the correct ids', async () => {
      (component as any).onDeleteUser(userMock);
      (component as any).targetUserId.set(2);

      await component.confirmDeleteUser();

      expect(usersStoreMock.deleteUser).toHaveBeenCalledWith(1, 2);
    });

    it('should close the modal after successful deletion', async () => {
      vi.spyOn(window, 'alert').mockImplementation(() => {});

      (component as any).onDeleteUser(userMock);
      (component as any).targetUserId.set(2);

      await component.confirmDeleteUser();

      expect((component as any).userToDelete()).toBeNull();
      expect((component as any).targetUserId()).toBeNull();
    });

    it('should display a success alert after deletion', async () => {
      const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

      (component as any).onDeleteUser(userMock);
      (component as any).targetUserId.set(2);

      await component.confirmDeleteUser();

      expect(alertSpy).toHaveBeenCalledOnce();
      expect(alertSpy).toHaveBeenCalledWith(
        expect.stringContaining('testuser'),
      );
      expect(alertSpy).toHaveBeenCalledWith(
        expect.stringContaining('3 article(s) transféré(s)'),
      );
      expect(alertSpy).toHaveBeenCalledWith(
        expect.stringContaining('seconduser'),
      );

      alertSpy.mockRestore();
    });

    it('should display the store error when deletion returns null', async () => {
      usersStoreMock.deleteUser.mockResolvedValue(null);
      usersStoreMock.error.set('Erreur de suppression');

      (component as any).onDeleteUser(userMock);
      (component as any).targetUserId.set(2);

      await component.confirmDeleteUser();

      expect((component as any).deleteError()).toBe(
        'Erreur de suppression',
      );

      expect((component as any).userToDelete()).toEqual(userMock);
    });

    it('should display the default error when deletion returns null without store error', async () => {
      usersStoreMock.deleteUser.mockResolvedValue(null);

      (component as any).onDeleteUser(userMock);
      (component as any).targetUserId.set(2);

      await component.confirmDeleteUser();

      expect((component as any).deleteError()).toBe(
        'Impossible de supprimer cet utilisateur.',
      );
    });

    it('should display an error when deletion throws an exception', async () => {
      usersStoreMock.deleteUser.mockRejectedValue(
        new Error('Erreur inattendue'),
      );

      (component as any).onDeleteUser(userMock);
      (component as any).targetUserId.set(2);

      await component.confirmDeleteUser();

      expect((component as any).deleteError()).toBe(
        'Une erreur est survenue lors de la suppression.',
      );
    });

    it('should reset deleting after successful deletion', async () => {
      (component as any).onDeleteUser(userMock);
      (component as any).targetUserId.set(2);

      await component.confirmDeleteUser();

      expect((component as any).deleting()).toBe(false);
    });

    it('should reset deleting after a failed deletion', async () => {
      usersStoreMock.deleteUser.mockRejectedValue(new Error('Erreur'));

      (component as any).onDeleteUser(userMock);
      (component as any).targetUserId.set(2);

      await component.confirmDeleteUser();

      expect((component as any).deleting()).toBe(false);
    });
  });

  // --------------------------------------------------
  // MODIFICATION DU ROLE
  // --------------------------------------------------

  describe('Role editing', () => {
    it('should open the role modal for the selected user', () => {
      (component as any).onEditUser(userMock);

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('app-user-role-modal'),
      ).not.toBeNull();
    });

    it('should close the role modal when onCloseRoleModal is called', () => {
      (component as any).onEditUser(userMock);

      (component as any).onCloseRoleModal();

      fixture.detectChanges();

      expect((component as any).selectedUser()).toBeNull();
      expect(
        fixture.nativeElement.querySelector('app-user-role-modal'),
      ).toBeNull();
    });

    it('should update the selected user role through the store', async () => {
      (component as any).onEditUser(userMock);

      const resolve = vi.fn();

      await component.onSaveRole({
        role: 'ADMIN',
        resolve,
      });

      expect(usersStoreMock.updateUser).toHaveBeenCalledWith(
        1,
        { role: 'ADMIN' },
      );

      expect(resolve).toHaveBeenCalledWith({ success: true });
    });

    it('should close the role modal after a successful update', async () => {
      (component as any).onEditUser(userMock);

      await component.onSaveRole({
        role: 'ADMIN',
        resolve: vi.fn(),
      });

      expect((component as any).selectedUser()).toBeNull();
    });

    it('should return an error when no user is selected', async () => {
      const resolve = vi.fn();

      await component.onSaveRole({
        role: 'ADMIN',
        resolve,
      });

      expect(resolve).toHaveBeenCalledWith({
        success: false,
        error: 'Aucun utilisateur sélectionné.',
      });

      expect(usersStoreMock.updateUser).not.toHaveBeenCalled();
    });

    it('should return the store error when role update fails', async () => {
      usersStoreMock.updateUser.mockResolvedValue(null);
      usersStoreMock.error.set('Modification refusée');

      (component as any).onEditUser(userMock);

      const resolve = vi.fn();

      await component.onSaveRole({
        role: 'ADMIN',
        resolve,
      });

      expect(resolve).toHaveBeenCalledWith({
        success: false,
        error: 'Modification refusée',
      });

      expect((component as any).selectedUser()).toEqual(userMock);
    });

    it('should return the default error when role update fails without store error', async () => {
      usersStoreMock.updateUser.mockResolvedValue(null);
      usersStoreMock.error.set(null);

      (component as any).onEditUser(userMock);

      const resolve = vi.fn();

      await component.onSaveRole({
        role: 'ADMIN',
        resolve,
      });

      expect(resolve).toHaveBeenCalledWith({
        success: false,
        error: 'Impossible de modifier le rôle.',
      });
    });
  });
});
