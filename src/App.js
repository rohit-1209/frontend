import React from 'react';
import AppHeader from './appheader';
import FileUploader from './fileuploader';
import './fileuploader.css';
import "boosted/dist/css/boosted.min.css";
// import "./styles/orange-theme.css";
import 'boosted/dist/css/orange-helvetica.min.css';
import "@scoop/scoop-web-client/dist/scoop-feedback.js"

import { Routes, Route } from 'react-router-dom';
import LoginPage from './loginpage';
import Navbar from './navbar';

function App() {
  return (
    <>
      <Navbar title="Auto Exploratory Data Analysis" />
    <Routes>
      <Route path="/" element={<LoginPage/>} />
      <Route path="/login" element={<LoginPage/>} />
      {/* <Route path="/data_overview" element={<DataOverview />} /> */}
      <Route path="/data_overview" element={<FileUploader />} />

    </Routes>
    <scoop-feedback project-id="f72b6abf-a5e0-4ce8-8c4a-744fac5a857b"></scoop-feedback>
    </>
  );
}

export default App;

