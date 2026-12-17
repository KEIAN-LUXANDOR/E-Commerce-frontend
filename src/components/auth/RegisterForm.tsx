"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { register, resendVerification } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { normaliseEmail, normalisePhone, validateRegister, type FieldErrors } from "@/lib/validators";
import { MARKET_GROUPS, type MarketCountryCode } from "@/lib/market/countries";
import { getCallingCode } from "@/lib/market/address-validation";
import { Button } from "@/components/ui/button";

export function RegisterForm() {
  const t = useTranslations("Customer.Auth");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneCountry, setPhoneCountry] = useState<MarketCountryCode>("US");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [resending, setResending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    const normalizedEmail = normaliseEmail(email);
    const errors = validateRegister({
      email: normalizedEmail,
      password,
      fullName: fullName.trim(),
      phone: phone.trim(),
      countryCode: phoneCountry,
    });

    // Check for client-side validation errors
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setLoading(true);

    try {
      const normalizedPhone = phone.trim() ? normalisePhone(phone, phoneCountry) : "";
      await register({
        fullName: fullName.trim(),
        email: normalizedEmail,
        password,
        phone: normalizedPhone || undefined,
      });
      setRegistered(true);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        if (err.errors && err.errors.length > 0) {
          const apiErrors: FieldErrors = {};
          err.errors.forEach(({ field, message }) => {
            apiErrors[field] = message;
          });
          setFieldErrors(apiErrors);
        } else {
          setError(
            err.detail ||
            err.title ||
            t("unexpectedError")
          );
        }
      } else {
        setError(err instanceof Error ? err.message : t("unexpectedErrorText"));
      }
      setLoading(false);
    }
  }

  async function handleResendVerification() {
    setResending(true);
    setError("");
    try {
      await resendVerification(normaliseEmail(email));
      setError(t("resendSent"));
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : t("resendSent"));
    } finally {
      setResending(false);
    }
  }

  if (registered) {
    return (
      <section className="space-y-5 text-center" aria-live="polite">
        <div className="rounded-xl border border-ok/30 bg-ok-bg/30 p-6 space-y-3">
          <div className="mx-auto grid size-12 place-items-center rounded-full bg-ok text-white">
            <CheckCircle2 className="size-6" />
          </div>
          <h2 className="font-serif text-2xl text-ink">{t("checkEmail")}</h2>
          <p className="text-sm text-slate leading-relaxed">
            {t("verificationLinkSentTo", { email })} {t("verifyBeforeSignIn")}
          </p>
        </div>
        {error && <p role="status" className="text-sm text-slate">{error}</p>}
        <div className="space-y-3 pt-2">
          <Button
            type="button"
            onClick={() => void handleResendVerification()}
            disabled={resending}
            size="lg"
            className="w-full"
            isLoading={resending}
          >
            {t("resendVerification")}
          </Button>
          <Link href="/login" className="block w-full">
            <Button variant="secondary" size="lg" className="w-full">
              {t("backToSignIn")}
            </Button>
          </Link>
        </div>
      </section>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 w-full">
      {error && (
        <div className="rounded-lg bg-out/10 border border-out/30 p-3.5 text-sm text-out text-center">
          {error}
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label htmlFor="fullName" className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1.5">
            {t("fullName")} *
          </label>
          <input
            id="fullName"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className={`w-full h-12 rounded-lg border bg-surface px-4 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-loupe/20 transition-all ${
              fieldErrors.fullName ? "border-out focus:border-out" : "border-line focus:border-ink"
            }`}
            placeholder={t("namePlaceholder")}
            required
          />
          {fieldErrors.fullName && <p className="mt-1 text-xs text-out">{fieldErrors.fullName}</p>}
        </div>

        <div>
          <label htmlFor="email" className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1.5">
            {t("emailAddress")} *
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={`w-full h-12 rounded-lg border bg-surface px-4 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-loupe/20 transition-all ${
              fieldErrors.email ? "border-out focus:border-out" : "border-line focus:border-ink"
            }`}
            placeholder={t("emailPlaceholder")}
            required
          />
          {fieldErrors.email && <p className="mt-1 text-xs text-out">{fieldErrors.email}</p>}
        </div>

        <div>
          <label htmlFor="phone" className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1.5">
            {t("phoneOptional")}
          </label>
          <div className="grid grid-cols-[minmax(110px,150px)_1fr] gap-2">
            <label htmlFor="phone-country" className="sr-only">{t("phoneCountry")}</label>
            <select
              id="phone-country"
              value={phoneCountry}
              onChange={(event) => setPhoneCountry(event.target.value as MarketCountryCode)}
              className="h-12 rounded-lg border border-line bg-surface px-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-loupe/20"
            >
              {MARKET_GROUPS.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.countries.map((country) => (
                    <option key={country.code} value={country.code}>{country.name}</option>
                  ))}
                </optgroup>
              ))}
            </select>
            <div className="relative min-w-0">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-sm text-slate"
              >
                +{getCallingCode(phoneCountry)}
              </span>
              <span id="phone-country-code" className="sr-only">
                Country calling code +{getCallingCode(phoneCountry)}.
              </span>
              <input
                id="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                aria-invalid={Boolean(fieldErrors.phone)}
                aria-describedby={`phone-country-code phone-help${fieldErrors.phone ? " phone-error" : ""}`}
                className={`h-12 w-full min-w-0 rounded-lg border bg-surface pl-14 pr-4 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-loupe/20 transition-all ${
                  fieldErrors.phone ? "border-out focus:border-out" : "border-line focus:border-ink"
                }`}
                placeholder={t("phone")}
              />
            </div>
          </div>
          <p id="phone-help" className="mt-1 text-xs text-slate">
            {t("localOrInternationalPhone")}
          </p>
          {fieldErrors.phone && <p id="phone-error" role="alert" className="mt-1 text-xs text-out">{fieldErrors.phone}</p>}
        </div>

        <div>
          <label htmlFor="password" className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1.5">
            {t("password")} *
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`w-full h-12 rounded-lg border bg-surface px-4 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-loupe/20 transition-all ${
              fieldErrors.password ? "border-out focus:border-out" : "border-line focus:border-ink"
            }`}
            placeholder={t("minimumPassword")}
            required
          />
          {fieldErrors.password && <p className="mt-1 text-xs text-out">{fieldErrors.password}</p>}
        </div>
      </div>

      <div className="pt-2">
        <Button
          type="submit"
          size="lg"
          className="w-full h-13 shadow-md"
          isLoading={loading}
          rightIcon={!loading ? <ArrowRight className="size-4" /> : undefined}
        >
          {t("createAccount")}
        </Button>
      </div>

      <div className="text-center text-sm text-slate pt-2">
        {t("alreadyAccount")} {" "}
        <Link href="/login" className="font-semibold text-ink hover:underline">
          {t("signIn")} →
        </Link>
      </div>
    </form>
  );
}

export default RegisterForm;