/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { Login } from './pages/Login';
import { Signup } from './pages/Signup';
import { Results } from './pages/Results';
import { Contact } from './pages/Contact';
import { Dashboard } from './pages/Dashboard';
import { Announcements } from './pages/Announcements';
import { PrintResult } from './pages/PrintResult'; 
import { NotFound } from './pages/NotFound'; // انزل تحت عشان تشوف كود الصفحة دي لو مش عندك

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* 1. المسارات اللي محتاجة الهيدر والـ Layout بتاع الموقع */}
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="loginForAdmins" element={<Login />} />
          <Route path="signupForAdmins" element={<Signup />} />
          <Route path="results" element={<Results />} />
          <Route path="contact" element={<Contact />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="admin" element={<Dashboard />} />
          <Route path="announcements" element={<Announcements />} />
        </Route>

        {/* 2. مسار الطباعة مستقل تماماً بره الـ Layout عشان ينزل سادة 100% */}
        <Route path="/print-result" element={<PrintResult />} />

        {/* 3. روت الـ 404 الأسطوري (أي روت مش متسجل فوق هيضرب هنا) */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}