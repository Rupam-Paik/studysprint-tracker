import { useEffect, useState, type FormEvent } from 'react';
import { Check, X } from 'lucide-react';
import type { ConfidenceRating, StudyEntry } from '../types/study';
import {
  DEFAULT_SUBJECTS,
  toLocalDateString,
  validateStudyEntry,
} from '../utils/studyAnalytics';

interface StudyEntryFormProps {
  initialEntry?: StudyEntry | null;
  availableSubjects: string[];
  preselectedSubject?: string;
  onSubmit: (data: {
    date: string;
    subject: string;
    topic: string;
    minutes: number;
    confidence: ConfidenceRating;
  }) => void;
  onCancel?: () => void;
  submitLabel?: string;
  compact?: boolean;
}

const CONFIDENCE_LABELS: Record<ConfidenceRating, string> = {
  1: '1 · Struggling',
  2: '2 · Shaky',
  3: '3 · Okay',
  4: '4 · Good',
  5: '5 · Mastered',
};

export function StudyEntryForm({
  initialEntry,
  availableSubjects,
  preselectedSubject,
  onSubmit,
  onCancel,
  submitLabel,
  compact = false,
}: StudyEntryFormProps) {
  const todayStr = toLocalDateString();
  const [date, setDate] = useState(initialEntry?.date ?? todayStr);
  const [subject, setSubject] = useState(
    initialEntry?.subject ?? preselectedSubject ?? 'Maths'
  );
  const [topic, setTopic] = useState(initialEntry?.topic ?? '');
  const [minutes, setMinutes] = useState(
    initialEntry ? String(initialEntry.minutes) : '45'
  );
  const [confidence, setConfidence] = useState<ConfidenceRating>(
    initialEntry?.confidence ?? 3
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    if (initialEntry) {
      setDate(initialEntry.date);
      setSubject(initialEntry.subject);
      setTopic(initialEntry.topic ?? '');
      setMinutes(String(initialEntry.minutes));
      setConfidence(initialEntry.confidence);
      setErrors({});
    }
  }, [initialEntry]);

  useEffect(() => {
    if (!initialEntry && preselectedSubject) {
      setSubject(preselectedSubject);
    }
  }, [preselectedSubject, initialEntry]);

  const subjectSuggestions = Array.from(
    new Set([...DEFAULT_SUBJECTS, ...availableSubjects])
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const result = validateStudyEntry(
      { date, subject, topic, minutes, confidence },
      todayStr
    );

    if (!result.valid || !result.normalized) {
      setErrors(result.errors as Record<string, string>);
      return;
    }

    setErrors({});
    onSubmit(result.normalized);

    if (!initialEntry) {
      setTopic('');
      setMinutes('45');
      setConfidence(3);
      setSavedNotice(`Logged ${result.normalized.minutes}m of ${result.normalized.subject}`);
      window.setTimeout(() => setSavedNotice(''), 2800);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className={`grid gap-4 ${compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'}`}>
        {/* Date */}
        <div>
          <label
            htmlFor={initialEntry ? 'edit-study-date' : 'add-study-date'}
            className="block text-xs font-medium text-slate-300 mb-1.5"
          >
            Study date
          </label>
          <input
            id={initialEntry ? 'edit-study-date' : 'add-study-date'}
            type="date"
            max={todayStr}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              if (errors.date) setErrors((prev) => ({ ...prev, date: '' }));
            }}
            aria-invalid={Boolean(errors.date)}
            className="w-full rounded-lg border border-slate-700/90 bg-[#090D1A] px-3 py-2 text-sm text-slate-100 font-mono tabular-nums focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400"
          />
          {errors.date && (
            <p role="alert" className="mt-1 text-xs text-rose-400">
              {errors.date}
            </p>
          )}
        </div>

        {/* Minutes */}
        <div>
          <label
            htmlFor={initialEntry ? 'edit-study-minutes' : 'add-study-minutes'}
            className="block text-xs font-medium text-slate-300 mb-1.5"
          >
            Minutes studied
          </label>
          <input
            id={initialEntry ? 'edit-study-minutes' : 'add-study-minutes'}
            type="number"
            min={1}
            max={1440}
            step={1}
            placeholder="e.g. 45"
            value={minutes}
            onChange={(e) => {
              setMinutes(e.target.value);
              if (errors.minutes) setErrors((prev) => ({ ...prev, minutes: '' }));
            }}
            aria-invalid={Boolean(errors.minutes)}
            className="w-full rounded-lg border border-slate-700/90 bg-[#090D1A] px-3 py-2 text-sm text-slate-100 font-mono tabular-nums placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400"
          />
          {errors.minutes && (
            <p role="alert" className="mt-1 text-xs text-rose-400">
              {errors.minutes}
            </p>
          )}
        </div>
      </div>

      {/* Subject */}
      <div>
        <label
          htmlFor={initialEntry ? 'edit-study-subject' : 'add-study-subject'}
          className="block text-xs font-medium text-slate-300 mb-1.5"
        >
          Subject
        </label>
        <input
          id={initialEntry ? 'edit-study-subject' : 'add-study-subject'}
          type="text"
          list={initialEntry ? 'edit-subject-options' : 'add-subject-options'}
          placeholder="e.g. Maths, Biology, History"
          value={subject}
          onChange={(e) => {
            setSubject(e.target.value);
            if (errors.subject) setErrors((prev) => ({ ...prev, subject: '' }));
          }}
          aria-invalid={Boolean(errors.subject)}
          className="w-full rounded-lg border border-slate-700/90 bg-[#090D1A] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400"
        />
        <datalist id={initialEntry ? 'edit-subject-options' : 'add-subject-options'}>
          {subjectSuggestions.map((subj) => (
            <option key={subj} value={subj} />
          ))}
        </datalist>

        {/* Quick subject picker buttons */}
        <div className="mt-2 flex flex-wrap gap-1.5">
          {DEFAULT_SUBJECTS.slice(0, 5).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setSubject(preset);
                if (errors.subject) setErrors((prev) => ({ ...prev, subject: '' }));
              }}
              className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subject.trim().toLowerCase() === preset.toLowerCase()
                  ? 'border-cyan-400/70 bg-cyan-400/15 text-cyan-200'
                  : 'border-slate-800 bg-[#0B1020] text-slate-300 hover:border-slate-700 hover:text-white'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>
        {errors.subject && (
          <p role="alert" className="mt-1 text-xs text-rose-400">
            {errors.subject}
          </p>
        )}
      </div>

      {/* Topic / Note (optional) */}
      <div>
        <label
          htmlFor={initialEntry ? 'edit-study-topic' : 'add-study-topic'}
          className="block text-xs font-medium text-slate-300 mb-1.5"
        >
          Topic or chapter (optional)
        </label>
        <input
          id={initialEntry ? 'edit-study-topic' : 'add-study-topic'}
          type="text"
          placeholder="e.g. Algebra, Cell Division, Essay Draft"
          value={topic}
          onChange={(e) => {
            setTopic(e.target.value);
            if (errors.topic) setErrors((prev) => ({ ...prev, topic: '' }));
          }}
          className="w-full rounded-lg border border-slate-700/90 bg-[#090D1A] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400"
        />
        {errors.topic && (
          <p role="alert" className="mt-1 text-xs text-rose-400">
            {errors.topic}
          </p>
        )}
      </div>

      {/* Confidence 1-5 */}
      <div>
        <span className="block text-xs font-medium text-slate-300 mb-1.5">
          Confidence rating (1 to 5)
        </span>
        <div
          role="radiogroup"
          aria-label="Confidence rating"
          className="grid grid-cols-5 gap-2"
        >
          {([1, 2, 3, 4, 5] as ConfidenceRating[]).map((rating) => {
            const active = confidence === rating;
            return (
              <button
                key={rating}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={CONFIDENCE_LABELS[rating]}
                onClick={() => setConfidence(rating)}
                className={`py-2 px-2 rounded-lg border text-sm font-mono tabular-nums font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  active
                    ? 'border-cyan-400 bg-cyan-400/20 text-cyan-200'
                    : 'border-slate-800 bg-[#090D1A] text-slate-300 hover:border-slate-600 hover:text-white'
                }`}
              >
                {rating}
              </button>
            );
          })}
        </div>
        <p className="mt-1.5 text-xs text-slate-400">
          Selected: {CONFIDENCE_LABELS[confidence]}
        </p>
        {errors.confidence && (
          <p role="alert" className="mt-1 text-xs text-rose-400">
            {errors.confidence}
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <div className="text-xs text-emerald-300" aria-live="polite">
          {savedNotice && (
            <span className="inline-flex items-center gap-1">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              {savedNotice}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-1 px-4 py-2 text-sm font-medium text-slate-300 hover:text-white border border-slate-700 rounded-lg transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Cancel
            </button>
          )}
          <button
            type="submit"
            className="px-5 py-2 text-sm font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-200"
          >
            {submitLabel ?? (initialEntry ? 'Save Changes' : 'Save Session')}
          </button>
        </div>
      </div>
    </form>
  );
}
