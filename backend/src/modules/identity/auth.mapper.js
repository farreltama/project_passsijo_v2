/**
 * Chooses which user fields the API returns.
 * The password hash, failed-login counter and lock time never leave the server.
 */

/** Public view of a user. */
export const toUserResponse = (user) => ({
  userId: user.userId,
  username: user.username,
  role: user.role,
  status: user.status,
  email: user.email ?? null,
  emailVerified: Boolean(user.emailVerifiedAt),
});

/** Response for GET /me. */
export const toProfileResponse = ({ user, staffRoles }) => ({
  ...toUserResponse(user),
  staffRoles: staffRoles.map((grant) => ({ code: grant.code, expiresAt: grant.expiresAt ?? null })),
});

/**
 * Response for login and refresh.
 * Browser clients get the refresh token as a cookie only; mobile clients get it in the body.
 */
export const toTokenResponse = (result, { includeRefreshToken }) => ({
  accessToken: result.accessToken,
  tokenType: 'Bearer',
  accessTokenExpiresAt: result.accessTokenExpiresAt,
  refreshTokenExpiresAt: result.refreshTokenExpiresAt,
  ...(includeRefreshToken ? { refreshToken: result.refreshToken } : {}),
  ...(result.user ? { user: toUserResponse(result.user) } : {}),
});
