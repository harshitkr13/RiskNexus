import React, { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';

export default function Workspace() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const main = useRef(null);
  const previousPath = useRef(pathname);
  let isManager = false;
  try {
    const payload = localStorage.getItem('token').split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    isManager = JSON.parse(atob(payload)).role === 'manager';
  } catch {
    // The protected API remains responsible for validating the session.
  }
  const riskDetail = pathname.startsWith("/risks/") && pathname !== "/risks/new";
  const dashboard = isManager ? '/manager/dashboard' : '/dashboard';

  useEffect(() => {
    if (previousPath.current !== pathname) main.current.focus();
    previousPath.current = pathname;
  }, [pathname]);

  function signOut() {
    localStorage.removeItem('token');
    navigate('/', { replace: true });
  }

  return (
    <div className="workspace">
      <a className="skip-link" href="#workspace-main">Skip to content</a>
      <header className="workspace-header">
        <div className="workspace-bar">
          <NavLink to={dashboard} className="wordmark"><span aria-hidden="true" />RiskNexus</NavLink>
          <nav className="workspace-nav" aria-label="Workspace">
            <NavLink to={dashboard} end>Overview</NavLink>
            {isManager ? <Link to="/manager/risks" aria-current={riskDetail || pathname === "/manager/risks" ? "page" : undefined}>Risk register</Link> : <>
              <Link to="/risks" aria-current={riskDetail || pathname === "/risks" ? "page" : undefined}>My risks</Link>
              <NavLink to="/risks/new" end>Report risk</NavLink>
            </>}
          </nav>
          <div className="workspace-account">
            <span>{isManager ? 'Manager' : 'Employee'}</span>
            <button type="button" onClick={signOut}>Sign out</button>
          </div>
        </div>
      </header>
      <main id="workspace-main" tabIndex={-1} ref={main}><Outlet /></main>
    </div>
  );
}
