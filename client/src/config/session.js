// These claims guide navigation and display. The API validates the session.
export function readSession(token = localStorage.getItem('token')) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload));
  } catch {
    return null;
  }
}
