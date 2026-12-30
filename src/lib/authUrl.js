/**
 * Reads what Supabase put in the URL after an email link was opened.
 * Recovery links arrive as #access_token=...&type=recovery; expired links as #error=...&error_description=...
 */
export function readAuthRedirect({ hash = '', search = '' } = {}) {
  const params = new URLSearchParams([hash.replace(/^#/, ''), search.replace(/^\?/, '')].filter(Boolean).join('&'));
  const code = params.get('error_code');
  let error = params.get('error_description') || params.get('error') || '';
  if (code === 'otp_expired') error = 'This password reset link is invalid or has expired. Please request a new one.';
  return { isRecovery: params.get('type') === 'recovery', error };
}

export function clearAuthRedirect() {
  if (window.location.hash || window.location.search) {
    window.history.replaceState(null, '', window.location.pathname);
  }
}
