import { describe, expect, it } from 'vitest';
import { readAuthRedirect } from './authUrl.js';

describe('readAuthRedirect', () => {
  it('detects a password recovery link', () => {
    expect(readAuthRedirect({ hash: '#access_token=abc&refresh_token=def&type=recovery' })).toEqual({ isRecovery: true, error: '' });
  });

  it('explains an expired reset link', () => {
    const r = readAuthRedirect({ hash: '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired' });
    expect(r.isRecovery).toBe(false);
    expect(r.error).toMatch(/expired/);
    expect(r.error).toMatch(/request a new one/);
  });

  it('passes through other auth errors and ignores normal URLs', () => {
    expect(readAuthRedirect({ search: '?error=server_error&error_description=Something+failed' }).error).toBe('Something failed');
    expect(readAuthRedirect({ hash: '', search: '' })).toEqual({ isRecovery: false, error: '' });
  });
});
