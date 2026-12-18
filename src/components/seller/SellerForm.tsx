"use client";

import { useState, type FormEvent, type InputHTMLAttributes } from "react";
import { useTranslations, useLocale } from "next-intl";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { Link, getPathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { ResendVerification } from "@/components/auth/ResendVerification";
import { ApiError } from "@/lib/api/client";
import { loginSeller, registerSeller } from "@/lib/api/sellers";
import { sessionStore } from "@/lib/session";
import type { SellerRegistration } from "@/lib/types/seller";

type Field = Exclude<keyof SellerRegistration, "country">;
const fields: Record<Field, InputHTMLAttributes<HTMLInputElement>> = {
  fullName: { autoComplete: "name", maxLength: 100, required: true, pattern: ".*\\S.*" },
  businessName: { autoComplete: "organization", maxLength: 150, required: true, pattern: ".*\\S.*" },
  email: { autoComplete: "email", type: "email", maxLength: 255, required: true, pattern: ".+@.+\\..+" },
  password: { autoComplete: "current-password", type: "password", required: true },
  phone: { type: "tel", autoComplete: "tel", placeholder: "+91 98765 43210", required: true,
    pattern: "\\+?[0-9][0-9 \\(\\)\\-]{6,23}", dir: "ltr" },
  city: { autoComplete: "address-level2", maxLength: 100 },
  gstNumber: { pattern: "[0-9]{2}[A-Za-z0-9]{13}", maxLength: 15, placeholder: "24ABCDE1234F1Z5" },
  website: { type: "url", pattern: "https?://\\S+", maxLength: 255, placeholder: "https://…" },
  about: { maxLength: 2000 },
};
const registrationKeys = (Object.keys(fields) as Field[]).filter((name) => name !== "password");
const loginKeys: Field[] = ["email", "password"];
const input = "mt-2 w-full rounded-sm border border-line-strong bg-white px-3 py-3 text-base focus:outline-loupe";
const title = "font-serif text-4xl leading-tight sm:text-5xl";
const link = "text-sm font-medium underline underline-offset-4";
const refusals: Record<string, "pending" | "rejected" | "suspended" | "wrong"> = {
  SELLER_PENDING: "pending", SELLER_REJECTED: "rejected", SELLER_SUSPENDED: "suspended", NOT_A_SELLER: "wrong",
};

export function SellerForm({ register = false, reason }: { register?: boolean; reason?: "suspended" | "expired" }) {
  const t = useTranslations("Seller");
  const auth = useTranslations("Customer.Auth");
  const locale = useLocale() as Locale;
  const session = sessionStore.useSession();
  const [busy, setBusy] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState("");
  const [error, setError] = useState(reason ? t(reason) : "");
  const [support, setSupport] = useState(reason === "suspended");
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const value = (name: Field) => String(data.get(name) ?? "").trim();
    const password = String(data.get("password") ?? "");
    const email = value("email").toLowerCase();
    setErrors({});
    setError("");
    setSupport(false);
    setVerificationEmail("");
    setBusy(true);
    try {
      if (register) {
        const phone = value("phone");
        const country = parsePhoneNumberFromString(phone, { defaultCountry: "IN", extract: false })?.country;
        if (!country) {
          setErrors({ phone: t("phoneCountryError") });
          return;
        }
        // The API requires a credential. The seller sets their own through email recovery.
        const initialPassword = Array.from(crypto.getRandomValues(new Uint8Array(32)),
          (byte) => byte.toString(16).padStart(2, "0")).join("");
        await registerSeller({
          email, password: initialPassword, fullName: value("fullName"), businessName: value("businessName"),
          phone, country, city: value("city") || undefined,
          gstNumber: value("gstNumber").toUpperCase() || undefined, website: value("website") || undefined,
          about: value("about") || undefined,
        });
        setVerificationEmail(email);
      } else {
        await loginSeller({ email, password });
        // Reload the shared session from /auth/me instead of treating a seller profile as an AuthUser.
        window.location.replace(getPathname({ locale, href: "/seller" }));
        return;
      }
    } catch (err) {
      if (err instanceof ApiError) {
        const refusal = err.code && Object.hasOwn(refusals, err.code) ? refusals[err.code] : null;
        if (err.status === 409 && register) setErrors({ email: t("taken") });
        else if (err.status === 401) setError(t("invalid"));
        else if (refusal) {
          if (refusal === "pending") setVerificationEmail(email);
          setSupport(refusal === "suspended");
          // The API may include its own rejection sentence before the review note.
          const note = refusal === "rejected"
            ? err.detail?.replace(/^Your seller application was not approved\.\s*(Reason:\s*)?/i, "").trim()
            : "";
          setError(note ? `${t(refusal)} ${note}` : t(refusal));
        } else {
          setErrors(err.fieldErrors);
          setError(err.detail || t("failed"));
        }
      } else setError(t("failed"));
    } finally {
      setBusy(false);
    }
  }

  if (register && verificationEmail) return <div className="space-y-5">
    <h1 className={title}>{t("received")}</h1><p role="status">{t("check")}</p>
    <ResendVerification email={verificationEmail} />
    <p className="text-sm">{t("passwordSetupAfterApproval")}</p>
    <Link className={link} href="/seller/login">{t("login")}</Link>
  </div>;

  if (!register && !reason && session.user) return <div className="space-y-5">
    <h1 className={title}>{t("login")}</h1>
    {session.user.role === "SELLER" ? <Link className={link} href="/seller">{t("profile")}</Link> :
      <><p>{t("switch")}</p><Link className={link} href="/account">{t("customer")}</Link></>}
  </div>;

  return (
    <>
      <form onSubmit={submit} className="space-y-6" aria-busy={busy}>
        <h1 className={title}>{t(register ? "apply" : "login")}</h1>
        {register && <p className="text-sm leading-6 text-slate">{t("intro")}</p>}
        <fieldset disabled={busy} className={register ? "grid gap-5 sm:grid-cols-2" : "grid gap-5"}>
          {(register ? registrationKeys : loginKeys).map(name => {
            const props = fields[name];
            const invalid = Boolean(errors[name]);
            return <label key={name} className={"min-w-0 text-sm font-medium " + (register && (name === "about" || name === "website") ? "sm:col-span-2" : "")}>
              {t(name)} {!props.required && <span className="text-xs text-slate">({t("optional")})</span>}
              {name === "about" ? <textarea name={name} maxLength={2000} rows={4} className={input} aria-invalid={invalid} /> :
                <input {...props} name={name} className={input} aria-invalid={invalid} />}
              {invalid && <span role="alert" className="mt-1 block text-xs text-out">{errors[name]}</span>}
            </label>;
          })}
        </fieldset>
        {error && <div role="alert" className="border-s-2 border-out bg-stone p-4 text-sm">{error} {support && <Link className={link} href="/contact">{t("support")}</Link>}</div>}
        <button disabled={busy || session.status === "loading"} className="btn btn-primary w-full disabled:opacity-60">
          {t(busy ? "loading" : register ? "submit" : "login")}
        </button>
        {!register && <Link className={link} href="/forgot-password">{auth("forgotPassword")}</Link>}
        <div className="flex flex-wrap justify-between gap-3">
          <Link className={link} href={register ? "/seller/login" : "/seller/register"}>{t(register ? "login" : "apply")}</Link>
          <Link className={link} href="/login">{t("customer")}</Link>
        </div>
      </form>
      {verificationEmail && <div className="mt-6 border-t border-line pt-4">
        <p className="mb-2 text-sm">{t("verify")}</p>
        <ResendVerification email={verificationEmail} />
      </div>}
    </>
  );
}
