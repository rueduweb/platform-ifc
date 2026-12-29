import {
  describe,
  it,
  expect,
  vi,
} from 'vitest';

describe('Vitest configuration', () => {
  it('should execute a basic test', () => {
    expect(true).toBe(true);
  });

  it('should support mocks', () => {
    const mock = vi.fn();

    mock();

    expect(mock).toHaveBeenCalledOnce();
  });

  it('should support spies', () => {
    const user = {
      getName: () => 'Football User',
    };

    const spy = vi.spyOn(user, 'getName');

    user.getName();

    expect(spy).toHaveBeenCalledOnce();
  });
});
