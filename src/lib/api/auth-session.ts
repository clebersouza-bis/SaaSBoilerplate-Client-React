let authToken: string | null = null;
let refreshTokenHandler: (() => Promise<boolean>) | null = null;

export function getAuthToken() {
  return authToken;
}

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function registerRefreshTokenHandler(handler: () => Promise<boolean>) {
  refreshTokenHandler = handler;
}

export async function refreshAuthSession() {
  if (!refreshTokenHandler) {
    return false;
  }

  return refreshTokenHandler();
}
