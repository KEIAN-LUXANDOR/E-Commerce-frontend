"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Mail, Phone, MapPin, Clock, MessageCircle, Send, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { site, whatsappUrl, telUrl, mailtoUrl } from "@/lib/site";
import { sendContactMessage } from "@/lib/api/support";
import { showToast } from "@/lib/stores";

export default function ContactPage() {
  const t = useTranslations("Customer.Contact");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [website, setWebsite] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const whatsappLink = whatsappUrl(
    message.trim()
      ? `Hello Keian Luxandor, my name is ${fullName.trim() || "a client"}. Inquiry: ${message.trim()}`
      : t("whatsappDefaultMessage")
  );
  const phoneLink = telUrl();
  const mailLink = mailtoUrl(t("mailSubject"));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!subject.trim() || !fullName.trim() || !email.trim() || !message.trim()) {
      showToast(t("contactRequiredFields"), {
        tone: "error",
      });
      return;
    }

    setLoading(true);

    try {
      await sendContactMessage({
        name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        subject: subject.trim(),
        orderNumber: orderNumber.trim(),
        message: message.trim(),
        website,
      });
      setSubmitted(true);
      showToast(t("inquiryReceivedToast"), {
        tone: "success",
      });
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : t("unableToSend"),
        { tone: "error" }
      );
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSubmitted(false);
    setSubject("");
    setOrderNumber("");
    setMessage("");
  };

  return (
    <div className="page py-12 sm:py-16">
      {/* Editorial Header */}
      <div className="max-w-2xl">
        <p className="eyebrow">{t("clientServices")}</p>
        <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-medium tracking-tight text-ink">
          {t("privateConsultation")}
        </h1>
        <p className="mt-3 text-sm text-slate leading-relaxed">
          {t("consultationDescription")}
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-12 items-start">
        {/* Left Column: Direct Contact & Atelier Details */}
        <div className="lg:col-span-5 space-y-8">
          <div className="border border-line bg-surface p-6 sm:p-8 space-y-6">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-ink border-b border-line pb-3">
              {t("showroomOffice")}
            </h2>

            <div className="space-y-4 text-xs">
              <div className="flex items-start gap-3">
                <MapPin className="size-4 text-ink shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-ink">{site.name} {t("showroomLabel")}</p>
                  <p className="text-slate mt-0.5">{site.addressLine}</p>
                  <p className="text-slate">
                    {site.city}, {site.state} — {site.pincode}
                  </p>
                  <p className="text-[11px] text-muted mt-1 italic">
                    {t("privateAppointment")}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="size-4 text-ink shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-ink">{t("viewingHours")}</p>
                  <p className="text-slate mt-0.5">{site.hours}</p>
                </div>
              </div>

              {phoneLink && (
                <div className="flex items-start gap-3">
                  <Phone className="size-4 text-ink shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-ink">{t("directTelephone")}</p>
                    <a
                      href={phoneLink}
                      className="text-slate hover:text-ink underline mt-0.5 inline-block font-mono"
                    >
                      {site.phone}
                    </a>
                  </div>
                </div>
              )}

              {mailLink && (
                <div className="flex items-start gap-3">
                  <Mail className="size-4 text-ink shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-ink">{t("electronicCorrespondence")}</p>
                    <a
                      href={mailLink}
                      className="text-slate hover:text-ink underline mt-0.5 inline-block"
                    >
                      {site.email}
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* Direct WhatsApp Concierge CTA */}
            {whatsappLink && (
              <div className="pt-4 border-t border-line">
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 rounded-none bg-[#1f7a4d] px-6 py-3.5 text-xs font-medium uppercase tracking-widest text-white hover:bg-[#18633e] transition-colors"
                >
                  <MessageCircle className="size-4" />
                  {t("whatsappGemologist")}
                </a>
                <p className="text-[11px] text-muted text-center mt-2">
                  {t("instantResponse")}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Contact & Private Appointment Form */}
        <div className="lg:col-span-7">
          <div className="border border-line bg-surface p-6 sm:p-8">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-ink border-b border-line pb-3 mb-6">
              {t("sendInquiryOrViewing")}
            </h2>

            {submitted ? (
              <div className="py-12 text-center space-y-4">
                <CheckCircle2 className="size-12 text-ok mx-auto" />
                <h3 className="font-serif text-2xl font-medium text-ink">{t("inquiryReceived")}</h3>
                <p className="text-xs text-slate max-w-md mx-auto leading-relaxed">
                  {t("inquiryThanks", { name: fullName, email })}
                </p>
                <div className="pt-4">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleReset}
                    className="text-xs uppercase tracking-widest px-6 py-2.5"
                  >
                    {t("sendAnotherMessage")}
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Honeypot field */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="page-website">{t("website")}</label>
                  <input
                    id="page-website"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>

                <div>
                  <label
                    htmlFor="page-subject"
                    className="block text-xs font-medium uppercase tracking-wider text-slate mb-1.5"
                  >
                    {t("subjectRequired")}
                  </label>
                  <select
                    id="page-subject"
                    name="subject"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full h-11 border border-line bg-surface px-3 text-xs text-ink focus:border-ink focus:outline-none"
                  >
                    <option value="" disabled>
                      {t("selectSubject")}
                    </option>
                    <option value="General gemological consultation">
                      {t("generalConsultation")}
                    </option>
                    <option value="How can I verify if a diamond is real?">
                      {t("verifyDiamond")}
                    </option>
                    <option value="How do I choose the right diamond for my budget?">
                      {t("chooseBudget")}
                    </option>
                    <option value="What is the difference between natural and lab-grown diamonds?">
                      {t("naturalLabDifference")}
                    </option>
                    <option value="Which diamond certification is best?">
                      {t("bestCertification")}
                    </option>
                    <option value="Why do diamond prices vary?">
                      {t("priceVariation")}
                    </option>
                    <option value="What is the return, exchange, or buyback policy?">
                      {t("returnPolicyQuestion")}
                    </option>
                    <option value="Are you available for B2B?">
                      {t("b2bQuestion")}
                    </option>
                    <option value="Question about a diamond">
                      {t("diamondQuestion")}
                    </option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="page-f2"
                      className="block text-xs font-medium uppercase tracking-wider text-slate mb-1.5"
                    >
                      {t("fullName")}
                    </label>
                    <input
                      id="page-f2"
                      name="name"
                      type="text"
                      required
                      placeholder={t("fullName")}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full h-11 border border-line bg-surface px-3 text-xs text-ink focus:border-ink focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="page-f3"
                      className="block text-xs font-medium uppercase tracking-wider text-slate mb-1.5"
                    >
                      {t("emailAddress")}
                    </label>
                    <input
                      id="page-f3"
                      name="email"
                      type="email"
                      required
                      placeholder="e.g. priya@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full h-11 border border-line bg-surface px-3 text-xs text-ink focus:border-ink focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="page-f4"
                    className="block text-xs font-medium uppercase tracking-wider text-slate mb-1.5"
                  >
                    {t("mobileOptional")}
                  </label>
                  <input
                    id="page-f4"
                    name="phone"
                    type="tel"
                    placeholder={t("mobilePlaceholder")}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-11 border border-line bg-surface px-3 text-xs text-ink focus:border-ink focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="page-order-number"
                    className="block text-xs font-medium uppercase tracking-wider text-slate mb-1.5"
                  >
                    {t("orderNumberOptionalLabel")}
                  </label>
                  <input
                    id="page-order-number"
                    name="orderNumber"
                    type="text"
                    placeholder={t("orderNumberExample")}
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(e.target.value)}
                    className="w-full h-11 border border-line bg-surface px-3 text-xs text-ink focus:border-ink focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="page-f5"
                    className="block text-xs font-medium uppercase tracking-wider text-slate mb-1.5"
                  >
                    {t("notesRequired")}
                  </label>
                  <textarea
                    id="page-f5"
                    name="message"
                    required
                    rows={4}
                    placeholder={t("notesPlaceholder")}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full border border-line bg-surface p-3 text-xs text-ink focus:border-ink focus:outline-none resize-none leading-relaxed"
                  />
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={loading}
                  isLoading={loading}
                  leftIcon={!loading ? <Send className="size-4" /> : undefined}
                  className="w-full shadow-md"
                >
                  {loading ? t("transmitting") : t("submitConsultation")}
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}