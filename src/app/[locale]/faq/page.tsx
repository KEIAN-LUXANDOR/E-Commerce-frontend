"use client";

import * as React from "react";
import { useState, useMemo } from "react";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { Search, ChevronDown, HelpCircle,  ArrowRight } from "lucide-react";

type FaqCategory = "certification" | "transit" | "returns" | "payment";

interface FaqItem {
  id: string;
  category: FaqCategory;
  question: string;
  answer: string;
}

const FAQ_KEYS = [
  { id: "cert-1", category: "certification", question: "cert1Question", answer: "cert1Answer" },
  { id: "cert-2", category: "certification", question: "cert2Question", answer: "cert2Answer" },
  { id: "cert-3", category: "certification", question: "cert3Question", answer: "cert3Answer" },
  { id: "transit-1", category: "transit", question: "transit1Question", answer: "transit1Answer" },
  { id: "transit-international", category: "transit", question: "transitInternationalQuestion", answer: "transitInternationalAnswer" },
  { id: "transit-2", category: "transit", question: "transit2Question", answer: "transit2Answer" },
  { id: "transit-3", category: "transit", question: "transit3Question", answer: "transit3Answer" },
  { id: "returns-1", category: "returns", question: "returns1Question", answer: "returns1Answer" },
  { id: "returns-2", category: "returns", question: "returns2Question", answer: "returns2Answer" },
  { id: "payment-1", category: "payment", question: "payment1Question", answer: "payment1Answer" },
  { id: "payment-2", category: "payment", question: "payment2Question", answer: "payment2Answer" },
] as const;

export default function FaqPage() {
  const t = useTranslations("Customer.Faq");
  const faqItems: FaqItem[] = FAQ_KEYS.map((item) => ({
    id: item.id,
    category: item.category,
    question: t(item.question),
    answer: t(item.answer),
  }));
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({
    "cert-1": true,
    "transit-1": true,
  });

  const toggleAccordion = (id: string) => {
    setOpenIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const filteredFaqs = useMemo(() => {
    return faqItems.filter((item) => {
      const matchesCategory =
        selectedCategory === "all" || item.category === selectedCategory;
      const matchesSearch =
        !search.trim() ||
        item.question.toLowerCase().includes(search.toLowerCase()) ||
        item.answer.toLowerCase().includes(search.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [faqItems, search, selectedCategory]);

  return (
    <div className="w-full bg-white text-[var(--color-ink)]">
      {/* Header */}
      <section className="border-b border-[var(--color-line)] bg-white py-12">
        <div className="page">
          <nav aria-label={t("breadcrumb")} className="mb-4 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--color-muted)]">
            <Link href="/" className="hover:text-[var(--color-ink)] transition-colors">
              {t("home")}
            </Link>
            <span>/</span>
            <span className="text-[var(--color-ink)] font-semibold">{t("breadcrumb")}</span>
          </nav>

          <div className="max-w-2xl">
            <p className="text-[12px] font-medium uppercase tracking-[0.18em] text-[var(--color-slate)]">
              {t("eyebrow")}
            </p>
            <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight text-[var(--color-ink)] sm:text-5xl">
              {t("titleLead")} <span className="italic">{t("titleEmphasis")}</span>
            </h1>
            <p className="mt-3 text-base text-[var(--color-slate)] leading-relaxed font-light">
              {t("intro")}
            </p>
          </div>

          {/* Search Input */}
          <div className="mt-8 max-w-xl">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-[var(--color-muted)]" aria-hidden="true" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("searchPlaceholder")} aria-label={t("searchLabel")}
                className="w-full h-12 border border-[var(--color-line)] bg-[var(--color-stone)] pl-11 pr-4 text-sm text-[var(--color-ink)] placeholder-[var(--color-muted)] focus:border-[var(--color-loupe)] focus:bg-white focus:outline-none rounded-sm"
              />
            </div>
          </div>

          {/* Filter Category Tabs */}
          <div className="mt-6 flex flex-wrap gap-2">
            {[
              { id: "all", label: t("categoryAll") },
              { id: "certification", label: t("categoryCertification") },
              { id: "transit", label: t("categoryDelivery") },
              { id: "returns", label: t("categoryReturns") },
              { id: "payment", label: t("categoryPayment") },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2 text-xs font-medium uppercase tracking-[0.08em] transition-colors rounded-sm ${
                  selectedCategory === cat.id
                    ? "bg-[var(--color-ink)] text-white"
                    : "border border-[var(--color-line)] bg-white text-[var(--color-slate)] hover:bg-[var(--color-stone)]"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Accordion Arena */}
      <section className="bg-[var(--color-stone)] py-16">
        <div className="page max-w-3xl">
          {filteredFaqs.length === 0 ? (
            <div className="py-12 text-center bg-white border border-[var(--color-line)] p-8">
              <HelpCircle className="mx-auto size-10 text-[var(--color-muted)] mb-3" />
              <h3 className="font-serif text-lg font-medium">{t("noMatchesTitle")}</h3>
              <p className="mt-1 text-xs text-[var(--color-slate)]">
                {t("noMatchesText")}
              </p>
              <Link
                href="/contact"
                className="mt-6 inline-block border border-[var(--color-line)] bg-[var(--color-stone)] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-[var(--color-ink)] hover:bg-[var(--color-stone-deep)]"
              >
                {t("contactConcierge")}
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[var(--color-line)] border border-[var(--color-line)] bg-white">
              {filteredFaqs.map((faq) => {
                const isOpen = Boolean(openIds[faq.id]);
                return (
                  <div key={faq.id} className="transition-colors hover:bg-[var(--color-stone)]/30">
                    <button
                      type="button"
                      onClick={() => toggleAccordion(faq.id)}
                      className="w-full flex items-center justify-between p-6 text-left"
                      aria-expanded={isOpen}
                    >
                      <span className="font-serif text-lg font-medium text-[var(--color-ink)] pr-4">
                        {faq.question}
                      </span>
                      <ChevronDown
                        className={`size-4 text-[var(--color-slate)] transition-transform duration-200 shrink-0 ${
                          isOpen ? "rotate-180 text-[var(--color-loupe)]" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-6 pt-0 text-sm text-[var(--color-slate)] leading-relaxed font-light border-t border-[var(--color-line)]/50 bg-[var(--color-stone)]/20">
                        <p className="pt-4">{faq.answer}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Need More Assistance Banner */}
          <div className="mt-12 border border-[var(--color-line)] bg-white p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div>
              <h3 className="font-serif text-xl font-medium text-[var(--color-ink)]">
                {t("assistanceTitle")}
              </h3>
              <p className="mt-1 text-xs text-[var(--color-slate)]">
                {t("assistanceText")}
              </p>
            </div>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-none bg-[var(--color-ink)] px-6 py-3 text-xs font-medium uppercase tracking-[0.14em] text-white hover:bg-[var(--color-loupe)] transition-colors shrink-0"
            >
              {t("contactConcierge")}
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
