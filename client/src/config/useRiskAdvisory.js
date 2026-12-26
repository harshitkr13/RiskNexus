import { useEffect, useRef, useState } from 'react';
import API_BASE_URL from '../config/api';

export function useRiskAdvisory({ endpoint, method, token, fallbackError, retry = false }) {
  const active = useRef(null);
  const [state, setState] = useState({ result: null, error: '', loading: false, retrying: false });

  useEffect(() => () => {
    const request = active.current;
    if (!request) return;
    clearTimeout(request.timer);
    request.controller.abort();
    active.current = null;
  }, []);

  async function generate() {
    if (active.current) return;
    const controller = new AbortController();
    const request = { controller };
    active.current = request;
    setState({ result: null, error: '', loading: true, retrying: false });

    async function attempt(retried) {
      let message = fallbackError;
      let temporaryFailure = true;
      try {
        const response = await fetch(API_BASE_URL + endpoint, {
          method,
          headers: { Authorization: 'Bearer ' + token },
          signal: controller.signal,
        });
        temporaryFailure = response.status >= 500;
        const body = await response.json();
        if (controller.signal.aborted) return;
        if (response.ok) {
          active.current = null;
          setState({ result: body, error: '', loading: false, retrying: false });
          return;
        }
        message = body.message || fallbackError;
      } catch {
        if (controller.signal.aborted) return;
      }

      if (retry && temporaryFailure && !retried) {
        setState(previous => ({ ...previous, retrying: true }));
        request.timer = setTimeout(() => attempt(true), 3000);
        return;
      }

      active.current = null;
      setState({ result: null, error: message, loading: false, retrying: false });
    }

    await attempt(false);
  }

  return { ...state, generate };
}
