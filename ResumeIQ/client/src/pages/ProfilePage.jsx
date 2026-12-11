import React, { useState, useEffect } from 'react';
import SeekerLayout from '../components/common/SeekerLayout';
import { useAuth } from '../context/AuthContext';
import { User, CheckCircle2 } from 'lucide-react';

export default function ProfilePage() {
  const { user, updateUserProfile } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [headline, setHeadline] = useState(user?.headline || '');
  const [education, setEducation] = useState(user?.education || '');
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '');
      setHeadline(user.headline || '');
      setEducation(user.education || '');
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccess(false);
    setError(null);
    setLoading(true);
    try {
      await updateUserProfile({ fullName, headline, education });
      setSuccess(true);
    } catch (err) {
      setError(err.message || 'Failed to update profile.');
    } finally { setLoading(false); }
  };

  return (
    <SeekerLayout>
      <div className="observatory-page profile-page mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Profile settings</h1>
          <p className="text-sm text-slate-500 mt-1">Manage the profile details connected to your resume workspace.</p>
        </div>

        {success && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm flex items-center space-x-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0"/>
            <span>Profile updated successfully!</span>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white p-8 rounded-2xl shadow-sm border space-y-6">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Email address (cannot be changed)</label>
            <input type="email" disabled value={user?.email || ''} className="w-full px-4 py-2.5 rounded-xl border bg-slate-100 text-slate-500 text-sm cursor-not-allowed" />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Full Name</label>
            <input type="text" required spellCheck value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border text-sm focus:ring-2 focus:ring-emerald-500" />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Professional Headline</label>
            <input type="text" spellCheck value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Product designer | accessibility & research" className="w-full px-4 py-2.5 rounded-xl border text-sm focus:ring-2 focus:ring-emerald-500" />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Education Background</label>
            <textarea rows={3} spellCheck value={education} onChange={(e) => setEducation(e.target.value)} placeholder="Degree, field of study, institution" className="w-full px-4 py-2.5 rounded-xl border text-sm focus:ring-2 focus:ring-emerald-500"/>
          </div>

          <button type="submit" disabled={loading} className="observatory-primary-button w-full">
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </SeekerLayout>
  );
}
