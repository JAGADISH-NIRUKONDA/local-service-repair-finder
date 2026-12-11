'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Eye, EyeOff, UserPlus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [registered, setRegistered] = useState(false);

  const passwordStrengthScore = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[a-z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;
  const passwordStrength =
    passwordStrengthScore >= 4
      ? 'Strong'
      : passwordStrengthScore >= 2
      ? 'Medium'
      : 'Weak';
  const strengthColor =
    passwordStrength === 'Strong'
      ? 'bg-emerald-500'
      : passwordStrength === 'Medium'
      ? 'bg-amber-500'
      : 'bg-red-500';

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    const form = event.currentTarget;
    if (!form.checkValidity()) {
      form.reportValidity();
      const firstInvalidField = [
        'register-name',
        'register-email',
        'register-password',
        'register-confirm-password',
      ]
        .map((id) => document.getElementById(id) as HTMLInputElement | null)
        .find((field) => field && !field.validity.valid);
      firstInvalidField?.focus();
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      document.getElementById('register-confirm-password')?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const result = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(result.error || 'Unable to create your account. Please try again.');
        return;
      }

      setRegistered(true);
    } catch {
      setError('Could not reach the server. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClearForm = () => {
    setName('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setShowConfirmPassword(false);
    setError('');
    setRegistered(false);
  };

  return (
    <div className="mx-auto max-w-md py-6 sm:py-10">
      <Card className="p-6 sm:p-8">
        {registered ? (
          <div className="text-center" role="status" aria-live="polite">
            <CheckCircle2 className="mx-auto h-10 w-10 text-[#10B981]" aria-hidden="true" />
            <h1 className="mt-3 font-heading text-2xl font-extrabold text-slate-900">
              Account created
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Your customer account is ready. You can continue exploring services.
            </p>
            <dl className="mt-5 space-y-3 rounded-xl border border-[#E2E8F0] bg-slate-50 p-4 text-left">
              <div>
                <dt className="text-xs font-medium text-slate-500">Name</dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-900">{name}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Email</dt>
                <dd className="mt-0.5 break-all text-sm font-semibold text-slate-900">{email}</dd>
              </div>
            </dl>
            <Link
              href="/"
              className="mt-6 inline-flex h-10 items-center justify-center rounded-xl bg-[#2563EB] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40"
            >
              Explore services
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
                <UserPlus className="h-5 w-5" aria-hidden="true" />
              </div>
              <h1 className="font-heading text-2xl font-extrabold text-slate-900">
                Create your account
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Register to get started with FixTrust.
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="register-name" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Full name
                </label>
                <div className="relative">
                  <Input
                    id="register-name"
                    autoComplete="name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    minLength={2}
                    maxLength={80}
                    aria-describedby="register-name-count"
                    required
                    className={name ? 'pr-11' : undefined}
                  />
                  {name && (
                    <button
                      type="button"
                      aria-label="Clear name"
                      onClick={() => setName('')}
                      className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-xl text-slate-500 transition-colors hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2563EB]/40"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <p
                  id="register-name-count"
                  aria-live="off"
                  className="mt-1 text-right text-xs text-slate-500"
                >
                  Character count: {name.length}/80
                </p>
              </div>

              <div>
                <label htmlFor="register-email" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Email address
                </label>
                <div className="relative">
                  <Input
                    id="register-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    maxLength={254}
                    required
                    aria-describedby="register-email-count"
                    className={email ? 'pr-11' : undefined}
                  />
                  {email && (
                    <button
                      type="button"
                      aria-label="Clear email address"
                      onClick={() => setEmail('')}
                      className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-xl text-slate-500 transition-colors hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2563EB]/40"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <p
                  id="register-email-count"
                  aria-live="off"
                  className="mt-1 text-right text-xs text-slate-500"
                >
                  Character count: {email.length}/254
                </p>
              </div>

              <div>
                <label htmlFor="register-password" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Password
                </label>
                <div className="relative">
                  <Input
                    id="register-password"
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    minLength={8}
                    maxLength={128}
                    required
                    className={password ? 'pr-11' : undefined}
                  />
                  {password && (
                    <button
                      type="button"
                      aria-label="Clear password"
                      onClick={() => setPassword('')}
                      className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-xl text-slate-500 transition-colors hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2563EB]/40"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500">Use at least 8 characters.</p>
                <div className="mt-2" aria-live="polite" aria-atomic="true">
                  <div
                    className="flex gap-1"
                    role="meter"
                    aria-label="Password strength"
                    aria-valuemin={0}
                    aria-valuemax={5}
                    aria-valuenow={passwordStrengthScore}
                    aria-valuetext={password ? passwordStrength : 'No password entered'}
                  >
                    {[1, 2, 3, 4, 5].map((segment) => (
                      <span
                        key={segment}
                        className={`h-1.5 flex-1 rounded-full ${
                          passwordStrengthScore >= segment ? strengthColor : 'bg-slate-200'
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Password strength: <span className="font-semibold">{password ? passwordStrength : 'Enter a password'}</span>
                  </p>
                </div>
              </div>

              <div>
                <label htmlFor="register-confirm-password" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Confirm password
                </label>
                <div className="relative">
                  <Input
                    id="register-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    minLength={8}
                    maxLength={128}
                    required
                    className="pr-20"
                  />
                  {confirmPassword && (
                    <button
                      type="button"
                      aria-label="Clear confirm password"
                      onClick={() => setConfirmPassword('')}
                      className="absolute inset-y-0 right-10 flex w-10 items-center justify-center text-slate-500 transition-colors hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2563EB]/40"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    aria-pressed={showConfirmPassword}
                    onClick={() => setShowConfirmPassword((visible) => !visible)}
                    className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-xl text-slate-500 transition-colors hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2563EB]/40"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                  {error}
                </p>
              )}

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? 'Creating account…' : 'Create account'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={handleClearForm}
                  disabled={submitting}
                >
                  Clear Form
                </Button>
              </div>
            </form>
          </>
        )}
      </Card>
    </div>
  );
}
