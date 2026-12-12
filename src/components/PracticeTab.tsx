import React, { useState } from 'react';
import { CheckCircle2, HelpCircle, RotateCcw, XCircle } from 'lucide-react';
import { PRACTICE_QUESTIONS } from '../data/lessons';

export const PracticeTab: React.FC = () => {
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const answeredCount = Object.keys(answers).length;
  const correctCount = PRACTICE_QUESTIONS.filter((q) => answers[q.id] === q.correctIndex).length;

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header Summary Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-slate-900/80 border border-slate-800">
        <div>
          <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-sky-400" />
            PCA Concept &amp; Math Practice Lab
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Verify your understanding of eigenvalues, covariance scaling, orthogonality, and reconstruction error.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 font-mono text-xs">
            Score:{' '}
            <span className="text-sky-400 font-bold">
              {correctCount}/{PRACTICE_QUESTIONS.length}
            </span>{' '}
            <span className="text-slate-500">({answeredCount} answered)</span>
          </div>
          {answeredCount > 0 && (
            <button
              onClick={() => setAnswers({})}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          )}
        </div>
      </div>

      {/* Questions List */}
      <div className="space-y-4">
        {PRACTICE_QUESTIONS.map((q, qIdx) => {
          const chosen = answers[q.id];
          const isAnswered = chosen !== undefined;
          const isCorrect = chosen === q.correctIndex;

          return (
            <div key={q.id} className="p-5 rounded-xl bg-slate-900/70 border border-slate-800/90 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">
                  Q{qIdx + 1} · {q.topic}
                </span>
                {isAnswered && (
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      isCorrect ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {isCorrect ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                    {isCorrect ? 'Correct' : 'Review Explanation'}
                  </span>
                )}
              </div>

              <p className="text-sm text-slate-100 font-medium leading-relaxed">{q.question}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                {q.options.map((opt, optIdx) => {
                  const selected = chosen === optIdx;
                  const rightOption = q.correctIndex === optIdx;
                  let btnStyle =
                    'bg-slate-950/80 border-slate-800 text-slate-300 hover:border-slate-600 hover:bg-slate-800/60';
                  if (isAnswered) {
                    if (rightOption) {
                      btnStyle = 'bg-emerald-950/50 border-emerald-500/60 text-emerald-200';
                    } else if (selected) {
                      btnStyle = 'bg-rose-950/50 border-rose-500/60 text-rose-200';
                    } else {
                      btnStyle = 'bg-slate-950/40 border-slate-800/60 text-slate-500';
                    }
                  }
                  return (
                    <button
                      key={optIdx}
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                      className={`text-left px-3.5 py-2.5 rounded-lg border text-xs transition cursor-pointer flex items-start gap-2 ${btnStyle}`}
                    >
                      <span className="font-mono text-slate-500 shrink-0">{String.fromCharCode(65 + optIdx)}.</span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              {isAnswered && (
                <div className="mt-2 p-3 rounded-lg bg-slate-950/90 border border-slate-800 text-xs text-slate-300 leading-relaxed">
                  <span className="font-semibold text-sky-400">Explanation: </span>
                  {q.explanation}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
