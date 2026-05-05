import { useState, useEffect, useCallback } from 'react';
import EmailCard from './EmailCard';
import AnalysisModal from './AnalysisModal';
import { fetchEmails, analyzeEmail, logout } from '../services/api';

export default function Dashboard({ user, onLogout }) {
  const [emails, setEmails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [analyses, setAnalyses] = useState({});
  const [loadingAnalysis, setLoadingAnalysis] = useState({});
  const [selectedAnalysis, setSelectedAnalysis] = useState(null);
  const [selectedEmail, setSelectedEmail] = useState(null);

  useEffect(() => {
    loadEmails();
  }, []);

  async function loadEmails() {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchEmails();
      setEmails(data.emails);
    } catch (err) {
      if (err.status === 401) {
        onLogout();
      } else {
        setError(err.message || 'Failed to load emails.');
      }
    } finally {
      setLoading(false);
    }
  }

  const handleAnalyze = useCallback(async (email) => {
    setLoadingAnalysis(prev => ({ ...prev, [email.id]: true }));
    try {
      const data = await analyzeEmail(email);
      setAnalyses(prev => ({ ...prev, [email.id]: data.analysis }));
      setSelectedEmail(email);
      setSelectedAnalysis(data.analysis);
    } catch (err) {
      alert(err.message || 'Analysis failed. Please try again.');
    } finally {
      setLoadingAnalysis(prev => ({ ...prev, [email.id]: false }));
    }
  }, []);

  const handleViewAnalysis = useCallback((email) => {
    if (analyses[email.id]) {
      setSelectedEmail(email);
      setSelectedAnalysis(analyses[email.id]);
    }
  }, [analyses]);

  async function handleLogout() {
    await logout();
    onLogout();
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Top nav */}
      <nav className="border-b border-white/10 px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
              <svg className="w-4 h-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
              </svg>
            </div>
            <span className="text-white font-semibold">Gmail Analyzer</span>
          </div>

          <div className="flex items-center gap-4">
            {user?.picture && (
              <img src={user.picture} alt={user.name} className="w-8 h-8 rounded-full border border-white/20" />
            )}
            <span className="text-slate-400 text-sm hidden sm:block">{user?.email}</span>
            <button
              onClick={handleLogout}
              className="text-slate-400 hover:text-white text-sm transition-colors"
            >
              Sign out
            </button>
          </div>
        </div>
      </nav>

      {/* Main content */}
      <main className="max-w-4xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white">Inbox</h1>
            <p className="text-slate-400 text-sm mt-1">
              {emails.length > 0 ? `${emails.length} recent emails` : 'Loading your emails...'}
            </p>
          </div>
          <button
            onClick={loadEmails}
            disabled={loading}
            className="flex items-center gap-2 text-sm px-4 py-2 rounded-lg bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10 transition-all disabled:opacity-50"
          >
            <svg className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>

        {/* States */}
        {error && (
          <div className="mb-6 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
            {error}
          </div>
        )}

        {loading && (
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-white/5 border border-white/10 rounded-xl p-5 animate-pulse">
                <div className="flex gap-4">
                  <div className="w-10 h-10 rounded-full bg-white/10" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-white/10 rounded w-1/3" />
                    <div className="h-3 bg-white/10 rounded w-1/2" />
                    <div className="h-3 bg-white/10 rounded w-3/4" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && !error && (
          <div className="space-y-3">
            {emails.map(email => (
              <EmailCard
                key={email.id}
                email={email}
                analysis={analyses[email.id]}
                isLoading={!!loadingAnalysis[email.id]}
                onAnalyze={handleAnalyze}
                onView={handleViewAnalysis}
              />
            ))}
          </div>
        )}
      </main>

      {/* Analysis modal */}
      {selectedAnalysis && selectedEmail && (
        <AnalysisModal
          email={selectedEmail}
          analysis={selectedAnalysis}
          onClose={() => { setSelectedAnalysis(null); setSelectedEmail(null); }}
        />
      )}
    </div>
  );
}
