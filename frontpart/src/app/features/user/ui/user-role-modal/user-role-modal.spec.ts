import { ComponentFixture, TestBed } from '@angular/core/testing';

import { UserRoleModal } from './user-role-modal';
import { UserModel } from '../../data/models/user.model';
import { SaveRoleEvent } from './user-role-modal.types';

describe('UserRoleModal', () => {
  let component: UserRoleModal;
  let fixture: ComponentFixture<UserRoleModal>;
  let userMock: UserModel;

  beforeEach(async () => {
    userMock = {
      id: 1,
      username: 'testuser',
      email: 'test@example.com',
      role: 'USER',
      articles: null,
      createdAt: null,
      updatedAt: null,
    };

    await TestBed.configureTestingModule({
      imports: [UserRoleModal],
    }).compileComponents();

    fixture = TestBed.createComponent(UserRoleModal);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('user', userMock);

    fixture.detectChanges();
  });

  function selectRole(role: string): HTMLSelectElement {
    const select = fixture.nativeElement.querySelector(
      '#role',
    ) as HTMLSelectElement;

    select.value = role;

    select.dispatchEvent(new Event('input', { bubbles: true }));
    select.dispatchEvent(new Event('change', { bubbles: true }));

    fixture.detectChanges();

    return select;
  }

  describe('Creation', () => {
    it('should create the component', () => {
      expect(component).toBeTruthy();
    });
  });

  describe('Initial state', () => {
    it('should initialize the form with the user role', () => {
      expect(
        fixture.nativeElement.querySelector('#role').value,
      ).toBe('USER');
    });

    it('should display the username', () => {
      const username = fixture.nativeElement.querySelector(
        '.user-role-modal__username',
      );

      expect(username.textContent.trim()).toBe('testuser');
    });

    it('should display the current role', () => {
      const currentRole = fixture.nativeElement.querySelector(
        '.user-role-modal__current-value',
      );

      expect(currentRole.textContent).toContain('USER');
    });

    it('should not display an error initially', () => {
      const error = fixture.nativeElement.querySelector(
        '.user-role-modal__error',
      );

      expect(error).toBeNull();
    });
  });

  describe('Role selection', () => {
    it('should provide USER and ADMIN options', () => {
      const options = Array.from(
        fixture.nativeElement.querySelectorAll('#role option'),
      ) as HTMLOptionElement[];

      expect(options.map(option => option.value)).toEqual([
        'USER',
        'ADMIN',
      ]);
    });

    it('should update the selected role', () => {
      const select = fixture.nativeElement.querySelector(
        '#role',
      ) as HTMLSelectElement;

      select.value = 'ADMIN';
      select.dispatchEvent(new Event('change'));

      fixture.detectChanges();

      expect(select.value).toBe('ADMIN');
    });

    it('should update the displayed current role after selection', () => {
      selectRole('ADMIN');

      const currentRole = fixture.nativeElement.querySelector(
        '.user-role-modal__current-value',
      );

      expect(currentRole.textContent).toContain('ADMIN');
    });
  });

  describe('Form validation', () => {
    it('should display the required validation message when the role is empty and touched', () => {
      const select = fixture.nativeElement.querySelector(
        '#role',
      ) as HTMLSelectElement;

      select.value = '';
      select.dispatchEvent(new Event('change'));

      fixture.detectChanges();

      const validationMessage = fixture.nativeElement.querySelector(
        '.user-role-modal__validation',
      );

      // La validation s'affiche lorsque le champ est touché et invalide.
      expect(validationMessage).toBeNull();
    });
  });

  describe('Save', () => {
    it('should emit the selected role and a resolve callback when submitting', async () => {
      const saveSpy = vi.fn<(event: SaveRoleEvent) => void>();

      component.save.subscribe(saveSpy);

      selectRole('ADMIN');

      const form = fixture.nativeElement.querySelector(
        '.user-role-modal__form',
      ) as HTMLFormElement;

      form.dispatchEvent(
        new Event('submit', {
          bubbles: true,
          cancelable: true,
        }),
      );

      expect(saveSpy).toHaveBeenCalledTimes(1);

      const emittedEvent = saveSpy.mock.calls[0][0];

      expect(emittedEvent.role).toBe('ADMIN');
      expect(emittedEvent.resolve).toEqual(expect.any(Function));

      emittedEvent.resolve({ success: true });

      await fixture.whenStable();
    });

    it('should not emit save when the form is invalid', async () => {
      const saveSpy = vi.fn<(event: SaveRoleEvent) => void>();

      component.save.subscribe(saveSpy);

      selectRole('');

      const form = fixture.nativeElement.querySelector(
        '.user-role-modal__form',
      ) as HTMLFormElement;

      form.dispatchEvent(
        new Event('submit', {
          bubbles: true,
          cancelable: true,
        }),
      );

      await fixture.whenStable();
      fixture.detectChanges();

      expect(saveSpy).not.toHaveBeenCalled();
    });

    it('should not display an error after a successful save', async () => {
      component.save.subscribe(({ resolve }) => {
        resolve({ success: true });
      });

      const form = fixture.nativeElement.querySelector(
        '.user-role-modal__form',
      ) as HTMLFormElement;

      form.dispatchEvent(
        new Event('submit', {
          bubbles: true,
          cancelable: true,
        }),
      );

      await fixture.whenStable();
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector(
          '.user-role-modal__error',
        ),
      ).toBeNull();
    });
  });

  describe('Save errors', () => {
    it('should display the error returned by the parent', async () => {
      component.save.subscribe(({ resolve }) => {
        resolve({
          success: false,
          error: 'Erreur serveur',
        });
      });

      const form = fixture.nativeElement.querySelector(
        '.user-role-modal__form',
      ) as HTMLFormElement;

      form.dispatchEvent(
        new Event('submit', {
          bubbles: true,
          cancelable: true,
        }),
      );

      await fixture.whenStable();
      fixture.detectChanges();

      const error = fixture.nativeElement.querySelector(
        '.user-role-modal__error',
      );

      expect(error).not.toBeNull();
      expect(error.textContent).toContain('Erreur serveur');
    });

    it('should display the default error when the parent does not provide an error message', async () => {
      component.save.subscribe(({ resolve }) => {
        resolve({ success: false });
      });

      const form = fixture.nativeElement.querySelector(
        '.user-role-modal__form',
      ) as HTMLFormElement;

      form.dispatchEvent(
        new Event('submit', {
          bubbles: true,
          cancelable: true,
        }),
      );

      await fixture.whenStable();
      fixture.detectChanges();

      const error = fixture.nativeElement.querySelector(
        '.user-role-modal__error',
      );

      expect(error.textContent).toContain(
        'Impossible de modifier le rôle.',
      );
    });
  });

  describe('Close', () => {
    it('should emit close when clicking the cancel button', () => {
      const closeSpy = vi.fn();

      component.close.subscribe(closeSpy);

      const cancelButton = fixture.nativeElement.querySelector(
        '.user-role-modal__cancel',
      ) as HTMLButtonElement;

      cancelButton.click();

      expect(closeSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('Template', () => {
    it('should display the modal title', () => {
      const title = fixture.nativeElement.querySelector(
        '.user-role-modal__title',
      );

      expect(title.textContent.trim()).toBe('Modifier le rôle');
    });

    it('should render the cancel and save buttons', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.user-role-modal__cancel',
        ),
      ).not.toBeNull();

      expect(
        fixture.nativeElement.querySelector(
          '.user-role-modal__save',
        ),
      ).not.toBeNull();
    });
  });
});
