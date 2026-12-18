'use client';

import { useState } from 'react';
import { CheckCircle2, Loader2, MessageSquarePlus, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

type FeedbackCategory = 'feedback' | 'review' | 'suggestion';

const CATEGORIES: { value: FeedbackCategory; label: string; placeholder: string }[] = [
  {
    value: 'feedback',
    label: 'Feedback',
    placeholder: 'Share your feedback about SkillRaah...',
  },
  {
    value: 'review',
    label: 'Review',
    placeholder: 'Write a review of your preparation experience...',
  },
  {
    value: 'suggestion',
    label: 'Suggestion',
    placeholder: 'Suggest a feature, topic, or improvement...',
  },
];

const MAX_WORDS = 50;

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function FooterFeedbackForm() {
  const [category, setCategory] = useState<FeedbackCategory>('feedback');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const activeCategory =
    CATEGORIES.find((c) => c.value === category) ?? CATEGORIES[0];
  const wordCount = countWords(message);
  const overWordLimit = wordCount > MAX_WORDS;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (trimmedMessage.length < 5) {
      setError('Please write at least 5 characters before submitting.');
      return;
    }
    if (countWords(trimmedMessage) > MAX_WORDS) {
      setError(`Please keep your ${activeCategory.label.toLowerCase()} within ${MAX_WORDS} words.`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: trimmedEmail,
          category,
          message: trimmedMessage,
          page_url:
            typeof window !== 'undefined' ? window.location.pathname : '/',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Could not submit right now. Please try again.');
        return;
      }
      setSuccess(
        data.message ??
          'Thank you! Your submission has been received by the SkillRaah team.'
      );
      setEmail('');
      setMessage('');
    } catch {
      setError('Network error. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-[#111827]/90 p-5 text-[#E2E8F0] shadow-[0_12px_32px_-16px_rgba(0,0,0,0.5)] ring-1 ring-inset ring-white/[0.06] sm:p-6">
      <div className="flex items-center gap-2">
        <MessageSquarePlus className="h-4 w-4 text-[#60A5FA]" />
        <h4 className="text-sm font-semibold tracking-tight text-white">
          Reviews, Suggestions &amp; Feedback
        </h4>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
        Help us improve SkillRaah for every student in Pakistan.
      </p>

      {success ? (
        <div
          role="status"
          className="mt-4 space-y-3 rounded-xl border border-[#4ADE80]/30 bg-[#4ADE80]/10 p-4 text-xs text-white"
        >
          <div className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4ADE80]" />
            <p className="font-medium leading-relaxed">{success}</p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setSuccess(null)}
            className="rounded-full border-white/15 bg-[#090E1A] text-white hover:bg-white/10"
          >
            Send another submission
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5" noValidate>
          <div
            role="radiogroup"
            aria-label="Submission type"
            className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-[#090E1A] p-1"
          >
            {CATEGORIES.map((item) => {
              const selected = category === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setCategory(item.value)}
                  className={cn(
                    'rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]',
                    selected
                      ? 'bg-[#FFFFFF] text-[#090E1A]'
                      : 'text-[#94A3B8] hover:text-white'
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="footer-feedback-email" className="text-xs font-medium text-[#CBD5E1]">
              Email <span className="text-[#F87171]">*</span>
            </Label>
            <Input
              id="footer-feedback-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@university.edu.pk"
              disabled={submitting}
              className="h-9 rounded-lg border-white/10 bg-[#090E1A] text-xs text-white placeholder:text-[#64748B] focus-visible:ring-[#60A5FA]"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="footer-feedback-message" className="text-xs font-medium text-[#CBD5E1]">
                {activeCategory.label} <span className="text-[#F87171]">*</span>
              </Label>
              <span
                className={cn(
                  'font-mono text-[10px] font-medium tabular-nums',
                  overWordLimit ? 'text-[#F87171]' : 'text-[#94A3B8]'
                )}
              >
                {wordCount}/{MAX_WORDS} words
              </span>
            </div>
            <Textarea
              id="footer-feedback-message"
              required
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={activeCategory.placeholder}
              disabled={submitting}
              className={cn(
                'min-h-[78px] resize-y rounded-lg border-white/10 bg-[#090E1A] text-xs text-white placeholder:text-[#64748B] focus-visible:ring-[#60A5FA]',
                overWordLimit && 'border-[#F87171] focus-visible:ring-[#F87171]'
              )}
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-[#F87171]/30 bg-[#F87171]/10 px-3 py-2 text-xs font-medium text-[#F87171]"
            >
              {error}
            </p>
          )}

          <Button
            type="submit"
            size="sm"
            className="h-9 w-full rounded-full bg-[#FFFFFF] text-xs font-semibold text-[#090E1A] shadow-none hover:bg-[#E2E8F0]"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send className="h-3.5 w-3.5" />
                Submit {activeCategory.label}
              </>
            )}
          </Button>
        </form>
      )}
    </div>
  );
}
