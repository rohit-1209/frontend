import React from 'react';
import { useLocation } from 'react-router-dom';
import LogoutButton from './logout';

const Navbar = ({ title }) => {
  const location = useLocation();

  return (
    <div className="bg-black title-bar" data-bs-theme="dark">
      <div className="container-fluid">
        <div className="navbar-brand d-flex align-items-center justify-content-between">
          {/* Logo and Title */}
          <div className="d-flex align-items-center">
            <img src='file.svg' alt="Orange Logo" className="orange-logo" />
            <h1 className="text-white ms-3 my-0">{title}</h1>
          </div>

          {/* Show LogoutButton only on /data_overview */}
          {location.pathname === '/data_overview' && <LogoutButton />}
        </div>
      </div>
    </div>
  );
};

export default Navbar;