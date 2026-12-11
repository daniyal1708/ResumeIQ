import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ShieldAlert } from 'lucide-react';

export default function NotFoundPage() {
  const { user } = useAuth();
  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center items-center px-4 text-white text-center">
      <ShieldAlert className="w-16 h-16 text-blue-500 mb-4" />
      <h1 className="text-4xl font-black">404</h1>
      <p className="text-slate-400 text-sm mt-1 mb-6">The page you are looking for does not exist.</p>
      <Link
        to={user?.role === 'ADMIN' ? '/admin/jobs' : '/dashboard'}
        className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition"
      >
        Go to Home
      </Link>
    </div>
  );
}
