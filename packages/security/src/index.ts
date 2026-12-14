// Permissions and roles
export { PERMISSIONS, isPermission, type Permission } from "../permissions/permissions";
export {
  DEFAULT_ROLE,
  ROLES,
  isRole,
  permissionsForRole,
  roleHasPermission,
  type Role,
} from "../permissions/roles";

// Authorization
export { authorize, type AccessDecision } from "../authorization/authorize";
export { isOperatorEmail, parseOperatorAllowlist } from "../authorization/operator";

// Authentication
export {
  createAuthenticationService,
  type AuthenticationOptions,
  type AuthenticationService,
} from "../authentication/service";
export {
  authFailure,
  authSuccess,
  type AuthFailure,
  type AuthFailureCode,
  type AuthGateway,
  type AuthResult,
  type AuthSuccess,
  type AuthUser,
} from "../authentication/types";

// Sessions
export {
  SESSION_MAX_AGE_MS,
  SESSION_MAX_AGE_SECONDS,
  hasSessionCookie,
  isSessionCookieName,
  isSessionExpired,
  type SessionUser,
} from "../sessions/session";
export {
  LOGIN_PATH,
  PUBLIC_API_ROUTES,
  PUBLIC_PAGES,
  SIGNED_OUT_ONLY_PAGES,
  isApiRoute,
  isPublicRoute,
  isSignedOutOnlyPage,
  normalizePath,
  permissionForRoute,
  routeVisibility,
  type RouteVisibility,
} from "../sessions/routes";
export { DEFAULT_REDIRECT, buildLoginRedirect, sanitizeRedirectPath } from "../sessions/redirect";
export { decideNavigation, type NavigationDecision, type NavigationInput } from "../sessions/guard";

// Validation
export {
  EMAIL_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  checkEmail,
  checkExistingPassword,
  checkNewPassword,
  normalizeEmail,
  validateNewPasswordInput,
  validatePasswordResetRequest,
  validateSignInInput,
  type AuthField,
  type AuthIssue,
  type AuthIssueCode,
  type NewPasswordInput,
  type PasswordResetRequest,
  type SignInInput,
  type Validated,
} from "../validation/input";

// Secrets
export {
  PUBLIC_ENV_PREFIX,
  SERVER_ONLY_KEYS,
  assertSafeEnvironment,
  checkServiceRoleKey,
  findPublicSecretNames,
  isSecretName,
  type ServiceRoleKeyProblem,
} from "../secrets/env";
export { redactEmail, redactRecord, redactSecret } from "../secrets/redact";

// Audit
export {
  AUDIT_ACTIONS,
  createAuditEvent,
  createAuditRecorder,
  type AuditAction,
  type AuditEvent,
  type AuditInput,
  type AuditOutcome,
  type AuditRecorder,
  type AuditSink,
} from "../audit/audit";
