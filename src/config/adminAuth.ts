/**
 * Configurable DEMO admin credentials for the hackathon prototype.
 *
 * SECURITY WARNING:
 * Frontend-only authentication is NOT production-secure. Credentials configured here
 * are visible in client bundles. A real deployment MUST implement server-side
 * authentication, hashed passwords, HTTP-only session cookies / JWTs, and RBAC.
 */
export const ADMIN_DEMO_CONFIG = {
  isDemoAuth: true,
  username: ((import.meta.env.VITE_ADMIN_USERNAME as string | undefined) || 'admin').trim(),
  password: (import.meta.env.VITE_ADMIN_PASSWORD as string | undefined) || 'viit2026',
  sessionStorageKey: 'viit_admin_session_v1',
  securityNotice:
    'Hackathon demo authentication only (frontend localStorage). Do not reuse real passwords — production deployments require backend authentication and authorization.',
} as const;
