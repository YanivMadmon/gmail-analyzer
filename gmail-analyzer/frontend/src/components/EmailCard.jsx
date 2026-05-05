const URGENCY_COLORS = {
  'Immediate': 'text-red-400 bg-red-400/10 border-red-400/30',
  'Within 24h': 'text-orange-400 bg-orange-400/10 border-orange-400/30',
  'This Week': 'text-yellow-400 bg-yellow-400/10 border-yellow-400/30',
  'Low Priority': 'text-green-400 bg-green-400/10 border-green-400/30',
  'Informational Only': 'text-slate-400 bg-slate-400/10 border-slate-400/30',
};

const SENTIMENT_COLORS = {
  'Urgent': 'text-red-300',
  'Frustrated': 'text-orange-300',
  'Concerned': 'text-yellow-300',
  'Professional': 'text-blue-300',
  'Formal': 'text-blue-300',
  'Friendly': 'text-green-300',
  'Grateful': 'text-emerald-300',
  'Casual': 'text-purple-300',
  'Neutral': 'text-slate-300',
};

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function senderName(from) {
  const match = from?.match(/^"?([^"<]+)"?\s*</);
  return match ? match[1].trim() : from?.split('@')[0] ?? 'Unknown';
}

export default function EmailCard({ email, onAnalyze, analysis, isLoading }) {
  const urgencyClass = analysis ? (URGENCY_COLORS[analysis.urgency] ?? URGENCY_COLORS['Informational Only']) : null;
  const sentimentClass = analysis ? (SENTIMENT_COLORS[analysis.sentiment?.label] ?? 'text-slate-300') : null;

  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-5 hover:bg-white/8 hover:border-white/20 transition-all duration-200">
      <div className="flex items-start justify-between gap-4">
        {/* Avatar */}
        <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold text-sm">
          {senderName(email.from).charAt(0).toUpperCase()}
        </div>

        <div className="flex-1 min-w-0">
          {/* Header row */}
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-white font-medium text-sm truncate">{senderName(email.from)}</span>
            <span className="text-slate-500 text-xs flex-shrink-0">{formatDate(email.date)}</span>
          </div>

          {/* Subject */}
          <p className="text-slate-200 text-sm font-medium mb-1 truncate">{email.subject}</p>

          {/* Snippet */}
          <p className="text-slate-500 text-xs line-clamp-2 mb-3">{email.snippet}</p>

          {/* Analysis badges */}
          {analysis && (
            <div className="flex flex-wrap gap-2 mb-3">
              <span className={`text-xs px-2 py-0.5 rounded-full border ${urgencyClass}`}>
                {analysis.urgency}
              </span>
              <span className={`text-xs font-medium ${sentimentClass}`}>
                {analysis.sentiment?.label}
              </span>
            </div>
          )}

          {/* Action button */}
          <button
            onClick={() => onAnalyze(email)}
            disabled={isLoading}
            className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 border border-blue-500/30 text-blue-300 hover:text-blue-200 transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Analyzing...
              </>
            ) : (
              <>
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.347.346A3.005 3.005 0 0112 21a3.005 3.005 0 01-2.121-.879l-.347-.347z" />
                </svg>
                {analysis ? 'Re-analyze' : 'Deep Analysis'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
