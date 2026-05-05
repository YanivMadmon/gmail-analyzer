import { useEffect } from 'react';

const URGENCY_CONFIG = {
  'Immediate': { color: 'text-red-400', bg: 'bg-red-400/10 border-red-400/30', icon: '🔴' },
  'Within 24h': { color: 'text-orange-400', bg: 'bg-orange-400/10 border-orange-400/30', icon: '🟠' },
  'This Week': { color: 'text-yellow-400', bg: 'bg-yellow-400/10 border-yellow-400/30', icon: '🟡' },
  'Low Priority': { color: 'text-green-400', bg: 'bg-green-400/10 border-green-400/30', icon: '🟢' },
  'Informational Only': { color: 'text-slate-400', bg: 'bg-slate-400/10 border-slate-400/30', icon: '⚪' },
};

const SENTIMENT_CONFIG = {
  'Urgent': { color: 'text-red-300', bg: 'bg-red-500/10 border-red-500/30' },
  'Frustrated': { color: 'text-orange-300', bg: 'bg-orange-500/10 border-orange-500/30' },
  'Concerned': { color: 'text-yellow-300', bg: 'bg-yellow-500/10 border-yellow-500/30' },
  'Professional': { color: 'text-blue-300', bg: 'bg-blue-500/10 border-blue-500/30' },
  'Formal': { color: 'text-blue-300', bg: 'bg-blue-500/10 border-blue-500/30' },
  'Friendly': { color: 'text-green-300', bg: 'bg-green-500/10 border-green-500/30' },
  'Grateful': { color: 'text-emerald-300', bg: 'bg-emerald-500/10 border-emerald-500/30' },
  'Casual': { color: 'text-purple-300', bg: 'bg-purple-500/10 border-purple-500/30' },
  'Neutral': { color: 'text-slate-300', bg: 'bg-slate-500/10 border-slate-500/30' },
};

function senderName(from) {
  const match = from?.match(/^"?([^"<]+)"?\s*</);
  return match ? match[1].trim() : from?.split('@')[0] ?? 'Unknown';
}

function Section({ title, icon, children }) {
  return (
    <div>
      <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-slate-500 mb-2">
        <span>{icon}</span>
        {title}
      </h3>
      {children}
    </div>
  );
}

export default function AnalysisModal({ email, analysis, onClose }) {
  // Close on Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const urgency = URGENCY_CONFIG[analysis.urgency] ?? URGENCY_CONFIG['Informational Only'];
  const sentimentStyle = SENTIMENT_CONFIG[analysis.sentiment?.label] ?? SENTIMENT_CONFIG['Neutral'];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-slate-900 border border-white/15 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
        {/* Modal header */}
        <div className="sticky top-0 bg-slate-900/95 backdrop-blur border-b border-white/10 px-6 py-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-slate-400 text-xs mb-1">{senderName(email.from)} · {email.from?.match(/<(.+)>/)?.[1] ?? ''}</p>
            <h2 className="text-white font-semibold text-base leading-snug line-clamp-2">{email.subject}</h2>
          </div>
          <button
            onClick={onClose}
            className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/15 text-slate-400 hover:text-white transition-all"
          >
            ✕
          </button>
        </div>

        {/* Modal body */}
        <div className="px-6 py-6 space-y-6">

          {/* Urgency + Sentiment row */}
          <div className="grid grid-cols-2 gap-3">
            <div className={`rounded-xl border p-4 ${urgency.bg}`}>
              <p className="text-slate-500 text-xs mb-1 uppercase tracking-wider">Urgency</p>
              <p className={`font-semibold ${urgency.color}`}>{urgency.icon} {analysis.urgency}</p>
            </div>
            <div className={`rounded-xl border p-4 ${sentimentStyle.bg}`}>
              <p className="text-slate-500 text-xs mb-1 uppercase tracking-wider">Sentiment</p>
              <p className={`font-semibold ${sentimentStyle.color}`}>{analysis.sentiment?.label}</p>
              <p className="text-slate-500 text-xs mt-1">{analysis.sentiment?.confidence} confidence</p>
            </div>
          </div>

          {/* Core intent */}
          <Section title="Core Intent" icon="🎯">
            <p className="text-slate-200 text-sm leading-relaxed bg-white/5 rounded-lg px-4 py-3 border border-white/10">
              {analysis.coreIntent}
            </p>
          </Section>

          {/* Sentiment explanation */}
          {analysis.sentiment?.explanation && (
            <Section title="Sentiment Analysis" icon="📊">
              <p className="text-slate-300 text-sm leading-relaxed">{analysis.sentiment.explanation}</p>
            </Section>
          )}

          {/* Action items */}
          <Section title="Action Items" icon="✅">
            {analysis.actionItems?.length > 0 ? (
              <ul className="space-y-2">
                {analysis.actionItems.map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-slate-200">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-blue-600/30 border border-blue-500/40 flex items-center justify-center text-blue-300 text-xs font-bold">
                      {i + 1}
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-slate-500 text-sm italic">No action required — informational only.</p>
            )}
          </Section>

          {/* Key entities */}
          {(analysis.keyEntities?.people?.length > 0 || analysis.keyEntities?.dates?.length > 0 || analysis.keyEntities?.topics?.length > 0) && (
            <Section title="Key Entities" icon="🔍">
              <div className="space-y-3">
                {analysis.keyEntities.people?.length > 0 && (
                  <EntityGroup label="People" items={analysis.keyEntities.people} color="blue" />
                )}
                {analysis.keyEntities.dates?.length > 0 && (
                  <EntityGroup label="Dates" items={analysis.keyEntities.dates} color="orange" />
                )}
                {analysis.keyEntities.topics?.length > 0 && (
                  <EntityGroup label="Topics" items={analysis.keyEntities.topics} color="purple" />
                )}
              </div>
            </Section>
          )}

          {/* Suggested reply tone */}
          {analysis.suggestedReplyTone && (
            <Section title="Suggested Reply Tone" icon="✍️">
              <div className="flex items-start gap-3 bg-white/5 rounded-lg px-4 py-3 border border-white/10">
                <span className="text-slate-400 text-lg">💬</span>
                <p className="text-slate-200 text-sm leading-relaxed">{analysis.suggestedReplyTone}</p>
              </div>
            </Section>
          )}
        </div>
      </div>
    </div>
  );
}

function EntityGroup({ label, items, color }) {
  const colors = {
    blue: 'bg-blue-500/10 text-blue-300 border-blue-500/20',
    orange: 'bg-orange-500/10 text-orange-300 border-orange-500/20',
    purple: 'bg-purple-500/10 text-purple-300 border-purple-500/20',
  };
  return (
    <div>
      <p className="text-slate-500 text-xs mb-1.5">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {items.map((item, i) => (
          <span key={i} className={`text-xs px-2.5 py-1 rounded-full border ${colors[color]}`}>{item}</span>
        ))}
      </div>
    </div>
  );
}
