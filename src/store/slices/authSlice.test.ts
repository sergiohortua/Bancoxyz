import { authReducer, clearCredentials, setCredentials } from './authSlice';

describe('authSlice', () => {
  it('starts with no credentials', () => {
    const state = authReducer(undefined, { type: '@@unknown' });
    expect(state.token).toBeNull();
    expect(state.user).toBeNull();
  });

  it('sets credentials on login', () => {
    const state = authReducer(
      undefined,
      setCredentials({
        token: 'jwt-test',
        user: { id: 2, name: 'Test User', email: 'test@example.com' },
      }),
    );
    expect(state.token).toBe('jwt-test');
    expect(state.user?.email).toBe('test@example.com');
  });

  it('clears credentials on logout', () => {
    const loggedIn = authReducer(
      undefined,
      setCredentials({
        token: 't',
        user: { id: 1, name: 'A', email: 'a@b.com' },
      }),
    );
    const after = authReducer(loggedIn, clearCredentials());
    expect(after.token).toBeNull();
    expect(after.user).toBeNull();
  });
});
