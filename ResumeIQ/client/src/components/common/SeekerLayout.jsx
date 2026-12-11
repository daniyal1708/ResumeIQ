import React from 'react';
import Navbar from './Navbar';

export default function SeekerLayout({ children }) {
  return (
    <div className="observatory-app">
      <Navbar />
      <main className="workspace-main">{children}</main>
    </div>
  );
}

