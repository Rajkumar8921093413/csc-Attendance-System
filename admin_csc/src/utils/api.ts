export const apiFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const token = sessionStorage.getItem('csc_token');
  const headers = new Headers(init?.headers);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  // Ensure Accept is application/json to handle Sanctum unauthenticated responses nicely
  headers.set('Accept', 'application/json');

  return fetch(input, { ...init, headers });
};
