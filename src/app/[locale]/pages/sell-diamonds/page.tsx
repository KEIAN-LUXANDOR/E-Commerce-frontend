import type { Metadata } from "next";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";
import {
  BadgeCheck,
  Building2,
  Gem,
  ShieldCheck,
  UploadCloud,
  Users,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Sell Diamonds",
  description:
    "Apply to present your diamond inventory through the KEIAN LUXANDOR marketplace.",
};

const benefits = [
  {
    title: "Qualified buyer access",
    text: "Present your inventory to customers and jewellery professionals through a premium marketplace.",
  },
  {
    title: "Professional listings",
    text: "Organize diamond specifications, certificates, media and availability in one structured catalogue.",
  },
  {
    title: "Protected seller access",
    text: "Manage inventory and enquiries through a secure account, unlocked only after approval.",
  },
  {
    title: "Certificate management",
    text: "Associate grading reports and provenance information with every submitted stone.",
  },
  {
    title: "Transparent workflow",
    text: "Understand seller verification and listing review before inventory is published.",
  },
  {
    title: "Enquiry management",
    text: "Receive and respond to diamond enquiries from verified customer conversations.",
  },
];

const categories = [
  "Natural Diamonds",
  "Lab-Grown Diamonds",
  "Certified Loose Diamonds",
  "Fancy Colour Diamonds",
  "Rough Diamonds",
  "Diamond Parcels and Lots",
];

const steps = [
  ["Apply", "Share your business and contact details."],
  ["Verify your email", "Follow the link in your inbox."],
  ["Application review", "We will email you when a decision is made."],
  ["Sign in", "After approval, view your seller profile and review note."],
];

const faqs = [
  ["Who can become a diamond seller?", "Business sellers and eligible individual sellers may apply, subject to the information and documents accepted for their jurisdiction."],
  ["Is admin approval mandatory?", "Yes. Account approval is required before inventory uploads, and each listing also requires separate approval before publication."],
  ["Which diamond certificates are accepted?", "Accepted laboratories and certificate requirements will be confirmed during verification and may vary by category or jurisdiction."],
  ["How does commission work?", "Any applicable commission or payment processing charge must be configured by the marketplace and disclosed before settlement."],
  ["How do customers contact sellers?", "Customers submit enquiries against a diamond. Seller contact details remain protected according to marketplace privacy settings."],
  ["How does diamond shipping work?", "Shipping eligibility, insurance, tracking and delivery procedures are reviewed by the marketplace and documented in the shipping policy."],
  ["When are payments settled?", "Settlement timing will be defined by the configured marketplace policy and any applicable order reconciliation process."],
];

export default async function SellDiamondsPage() {
  const t = await getTranslations("Seller");
  return (
    <div className="overflow-hidden bg-paper">
      <section className="relative isolate min-h-[620px] border-b border-white/10 bg-[#111111] text-white">
        <Image
          src="/hero/loose-stone.webp"
          alt="Loose diamond in a premium jewellery setting"
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#111111_8%,rgba(17,17,17,.82)_48%,rgba(17,17,17,.25)_100%)]" />
        <div className="page relative z-10 flex min-h-[620px] items-center py-20">
          <div className="max-w-3xl">
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.24em] text-[#E7D0A1]">
              KEIAN LUXANDOR Marketplace
            </p>
            <h1 className="max-w-2xl font-serif text-5xl leading-[0.95] sm:text-6xl lg:text-7xl">
              Sell Your Diamonds With KEIAN LUXANDOR
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-white/78 sm:text-lg">
              Connect your diamond inventory with customers and jewellery professionals through a trusted, premium diamond marketplace.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/seller/register"
                className="inline-flex h-12 items-center justify-center rounded-sm bg-[#E7D0A1] px-7 text-xs font-semibold uppercase tracking-[0.16em] text-[#111111] transition-colors hover:bg-[#C9A96E]"
              >
                {t("apply")}
              </Link>
              <Link
                href="/seller/login"
                className="inline-flex h-12 items-center justify-center rounded-sm border border-white/35 px-7 text-xs font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:border-[#E7D0A1] hover:text-[#E7D0A1]"
              >
                {t("login")}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="page py-16 lg:py-24">
        <div className="max-w-2xl">
          <p className="section-eyebrow mb-3">Built for professional suppliers</p>
          <h2 className="font-serif text-4xl leading-tight sm:text-5xl">Why Sell With KEIAN?</h2>
        </div>
        <div className="mt-10 grid gap-px overflow-hidden rounded-sm border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map((benefit, index) => (
            <article key={benefit.title} className="bg-surface p-6 sm:p-8">
              <span className="mb-5 grid size-10 place-items-center rounded-full border border-[#C9A96E]/40 text-[#C9A96E]">
                {[<Users key="users" />, <Gem key="gem" />, <ShieldCheck key="shield" />, <BadgeCheck key="badge" />, <Building2 key="building" />, <UploadCloud key="upload" />][index]}
              </span>
              <h3 className="font-serif text-2xl">{benefit.title}</h3>
              <p className="mt-3 text-sm leading-6 text-slate">{benefit.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-stone py-16 lg:py-24">
        <div className="page">
          <div className="grid gap-10 lg:grid-cols-[0.72fr_1.28fr]">
            <div>
              <p className="section-eyebrow mb-3">The process</p>
              <h2 className="font-serif text-4xl leading-tight sm:text-5xl">How It Works</h2>
              <p className="mt-5 max-w-md text-sm leading-7 text-slate">
                Applications and profile access are available here. Inventory uploads and listings are not yet available in the seller portal.
              </p>
            </div>
            <ol className="divide-y divide-line border-y border-line">
              {steps.map(([title, text], index) => (
                <li key={title} className="grid grid-cols-[48px_1fr] gap-4 py-5 sm:grid-cols-[64px_1fr]">
                  <span className="font-serif text-3xl text-[#C9A96E]">0{index + 1}</span>
                  <div>
                    <h3 className="font-serif text-xl text-ink">{title}</h3>
                    <p className="mt-1 text-sm leading-6 text-slate">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="page py-16 lg:py-24">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <p className="section-eyebrow mb-3">Inventory categories</p>
            <h2 className="font-serif text-4xl leading-tight sm:text-5xl">Diamond Categories</h2>
            <p className="mt-5 max-w-xl text-sm leading-7 text-slate">
              Supported categories can be enabled or disabled by marketplace administrators. Origin and certification must be disclosed accurately.
            </p>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {categories.map((category) => (
                <div key={category} className="flex items-center gap-3 border-b border-line py-4 text-sm font-medium">
                  <Gem className="size-4 shrink-0 text-[#C9A96E]" />
                  {category}
                </div>
              ))}
            </div>
          </div>
          <div className="relative min-h-[380px] overflow-hidden rounded-sm">
            <Image
              src="/editorial/diamond-macro.jpg"
              alt="Diamond and jewellery craftsmanship"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      <section className="bg-[#111111] py-16 text-white lg:py-24">
        <div className="page grid gap-10 lg:grid-cols-2">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#E7D0A1]">Verification</p>
            <h2 className="font-serif text-4xl leading-tight sm:text-5xl">Seller Requirements</h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            {[
              "Business registration certificate",
              "GST certificate, where applicable",
              "PAN or applicable business tax identification",
              "Business address proof",
              "Authorized representative and identity details",
              "Bank account verification for settlements",
            ].map((item) => (
              <p key={item} className="flex items-start gap-3 text-sm leading-6 text-white/75">
                <BadgeCheck className="mt-0.5 size-4 shrink-0 text-[#E7D0A1]" />
                {item}
              </p>
            ))}
          </div>
        </div>
      </section>

      <section className="page py-16 lg:py-24">
        <div className="grid gap-10 lg:grid-cols-[0.38fr_0.62fr]">
          <div>
            <p className="section-eyebrow mb-3">Common questions</p>
            <h2 className="font-serif text-4xl leading-tight sm:text-5xl">Seller FAQ</h2>
          </div>
          <div className="divide-y divide-line border-y border-line">
            {faqs.map(([question, answer]) => (
              <details key={question} className="group py-5">
                <summary className="cursor-pointer list-none pr-8 font-serif text-xl text-ink marker:hidden">
                  {question}
                </summary>
                <p className="mt-3 max-w-2xl text-sm leading-7 text-slate">{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-line bg-sand">
        <div className="page flex flex-col items-start justify-between gap-6 py-10 sm:flex-row sm:items-center">
          <div>
            <p className="font-serif text-2xl">Ready to apply?</p>
            <p className="mt-1 text-sm text-slate">Create your account and begin the verification process.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/seller/register" className="inline-flex h-11 items-center justify-center rounded-sm bg-ink px-6 text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-loupe">
              {t("apply")}
            </Link>
            <Link href="/seller/login" className="inline-flex h-11 items-center justify-center rounded-sm border border-line-strong px-6 text-xs font-semibold uppercase tracking-[0.16em] text-ink hover:border-ink">
              {t("login")}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
