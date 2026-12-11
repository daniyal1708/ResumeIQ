import React from 'react';
import Navbar from './Navbar';
import ScrollReveal from './ScrollReveal';

export default function AdminLayout({ children }) {
  return (
    <div className="observatory-app min-h-screen">
      <Navbar />
      <main className="observatory-page page-enter w-full min-w-0 p-8 max-w-7xl mx-auto max-md:p-5 max-sm:p-4">
        <ScrollReveal className="min-h-full">{children}</ScrollReveal>
      </main>
    </div>
  );
}
