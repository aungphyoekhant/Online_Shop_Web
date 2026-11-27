import Keycloak from 'keycloak-js';

export const keycloak = new Keycloak({
  url: import.meta.env.VITE_KEYCLOAK_URL ?? 'http://localhost:8080',
  realm: import.meta.env.VITE_KEYCLOAK_REALM ?? 'online-shop',
  clientId: import.meta.env.VITE_KEYCLOAK_CLIENT_ID ?? 'online-shop-web',
});

export async function getAccessToken() {
  if (keycloak.authenticated && keycloak.isTokenExpired(30)) await keycloak.updateToken(30);
  return keycloak.token;
}
