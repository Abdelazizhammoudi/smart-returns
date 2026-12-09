/** Retrieves a browser cookie value by name. */
/** Read a named cookie, including Django's CSRF token. */
function getCookie(name) {
  return document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith(`${name}=`))
    ?.split('=')[1] || '';
}

/**
 * Sends a request to the Django API and returns its JSON response.
 * Request bodies are sent as POST requests with CSRF protection.
 */
/** Call a same-origin JSON endpoint; include CSRF for mutations and surface API errors. */
export async function api(path, body) {
  // Same-origin requests reuse Django's session cookie; writes include the CSRF token.
  const response = await fetch(
    `/api/${path}/`,
    body === undefined
      ? {}
      : {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': decodeURIComponent(getCookie('csrftoken')),
          },
          body: JSON.stringify(body),
        },
  );

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error('Backend unavailable or session expired. Reload and check Django.');
  }

  if (!response.ok) {
    throw new Error(result.error || 'Request failed.');
  }

  return result;
}
