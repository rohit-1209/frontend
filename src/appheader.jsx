import React from "react";
import "./appheader.css";

const AppHeader = () => {
  return (
    <header className="fixed-header" data-bs-theme="dark">
      <nav className="navbar navbar-expand-lg bg-dark" aria-label="Global navigation">
        <div className="container-xxl">
          <div className="navbar-brand me-auto me-lg-4 d-flex align-items-center">
            <a className="stretched-link" href="#">
              <img
                src="/images/orange-logo.svg"
                width="50"
                height="50"
                alt="Logo"
                loading="lazy"
              />
            </a>
            <h1 className="ms-3 mb-0 h4 text-white">
              Auto Exploratory Data Analysis
            </h1>
          </div>
        </div>
      </nav>
    </header>
  );
};

export default AppHeader;
