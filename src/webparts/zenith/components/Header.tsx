import * as React from 'react';
import { User, ActiveTab } from '../models/types';

interface HeaderProps {
  user: User;
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
}

const Header: React.FC<HeaderProps> = ({ user, activeTab, setActiveTab }) => {
  const navItems = [
    { id: ActiveTab.Dashboard, label: 'Dashboard', icon: 'bi-speedometer2' },
    { id: ActiveTab.Attendance, label: 'Attendance', icon: 'bi-calendar-check' },
    { id: ActiveTab.Leave, label: 'Leave', icon: 'bi-file-earmark-text' },
  ];

  return (
    <header>
      <nav className="navbar navbar-expand-md bg-body-tertiary shadow-sm sticky-top">
        <div className="container-fluid">
          <a className="navbar-brand d-flex align-items-center gap-2" href="#">
            <svg className="text-primary" width="32" height="32" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z"/></svg>
            <span className="fw-bold fs-5">Zenith</span>
          </a>
          
          <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#mainNavbar" aria-controls="mainNavbar" aria-expanded="false" aria-label="Toggle navigation">
            <span className="navbar-toggler-icon"></span>
          </button>

          <div className="collapse navbar-collapse" id="mainNavbar">
            <ul className="navbar-nav mx-auto mb-2 mb-md-0">
              {navItems.map((item) => (
                <li key={item.id} className="nav-item">
                  <button
                    onClick={() => setActiveTab(item.id)}
                    className={`nav-link d-flex align-items-center gap-2 ${activeTab === item.id ? 'active fw-semibold' : ''}`}
                    aria-current={activeTab === item.id ? 'page' : undefined}
                  >
                    <i className={item.icon}></i>
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>

            <div className="d-flex align-items-center">
                <span className="navbar-text me-3 d-none d-sm-block">{user.name}</span>
                <img className="rounded-circle" width="40" height="40" src={user.avatarUrl} alt="User avatar" />
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
};

export default Header;
