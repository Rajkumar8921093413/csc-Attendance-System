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

export const handleApiError = async (response: Response, defaultMessage: string = 'An error occurred.') => {
  try {
    const errData = await response.json();
    if (errData.errors) {
      const messages = Object.values(errData.errors).flat().join(' ');
      return new Error(messages || errData.message || defaultMessage);
    }
    return new Error(errData.message || defaultMessage);
  } catch (e) {
    return new Error(defaultMessage);
  }
};

