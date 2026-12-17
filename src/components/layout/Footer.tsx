import { Link } from "@/i18n/navigation";
import { ShieldCheck, FileCheck2, Truck, RotateCcw } from "lucide-react";
import { site } from "@/lib/site";
import { Logo } from "@/components/layout/Logo";
import { NewsletterForm } from "@/components/layout/NewsletterForm";
import { CurrentYear } from "@/components/layout/CurrentYear";
import { MarketSelector } from "@/components/market/MarketSelector";
import { useTranslations } from "next-intl";

export function Footer() {
  const t = useTranslations("Footer");

  return (
    <footer className="border-t border-white/10 bg-brand-anchor text-white">
      {/* Promise Strip */}
      <div className="border-b border-line bg-sand text-ink">
        <div className="page grid grid-cols-1 gap-6 py-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-start gap-3">
            <FileCheck2 className="h-5 w-5 shrink-0 text-ink mt-0.5" />
            <div>
              <p className="text-sm font-medium text-ink">{t("certifiedTitle")}</p>
              <p className="text-xs text-slate mt-0.5">
                {t("certifiedDescription")}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 shrink-0 text-ink mt-0.5" />
            <div>
              <p className="text-sm font-medium text-ink">{t("checkedTitle")}</p>
              <p className="text-xs text-slate mt-0.5">
                {t("checkedDescription")}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Truck className="h-5 w-5 shrink-0 text-ink mt-0.5" />
            <div>
              <p className="text-sm font-medium text-ink">{t("deliveryTitle")}</p>
              <p className="text-xs text-slate mt-0.5">
                {t("deliveryDescription")}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <RotateCcw className="h-5 w-5 shrink-0 text-ink mt-0.5" />
            <div>
              <p className="text-sm font-medium text-ink">{t("returnsTitle", { days: site.returnDays })}</p>
              <p className="text-xs text-slate mt-0.5">
                {t("returnsDescription")}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Columns */}
      <div className="page grid grid-cols-1 gap-10 py-14 text-white md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2 space-y-4">
          <Logo className="[&_img]:brightness-0 [&_img]:invert" />
          <p className="max-w-sm text-sm text-white/70 leading-relaxed">
            {t("description")}
          </p>
          <div className="text-xs text-white/65 space-y-1">
            {site.addressLine && <p>{site.addressLine}</p>}
            {site.hours && <p>{t("hours")}: {t("hoursValue")}</p>}
            {site.phone && (
              <p>
                {t("phone")}:{" "}
                <a href={`tel:${site.phone}`} className="text-white/90 transition-colors hover:text-[#D5C09A] hover:underline">
                  {site.phone}
                </a>
              </p>
            )}
            {site.email && (
              <p>
                {t("email")}:{" "}
                <a href={`mailto:${site.email}`} className="text-white/90 transition-colors hover:text-[#D5C09A] hover:underline">
                  {site.email}
                </a>
              </p>
            )}
          </div>
          <div className="pt-2 max-w-sm">
            <NewsletterForm />
          </div>
          <div className="max-w-sm pt-2">
            <MarketSelector labelClassName="text-white/80" />
          </div>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E7D8BD]">{t("shop")}</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-white/65">
            <li>
              <Link href="/diamonds" className="transition-colors hover:text-[#E7D8BD]">
                {t("allDiamonds")}
              </Link>
            </li>
            <li>
              <Link href="/diamonds/natural" className="transition-colors hover:text-[#E7D8BD]">
                {t("naturalDiamonds")}
              </Link>
            </li>
            <li>
              <Link href="/diamonds/lab-grown" className="transition-colors hover:text-[#E7D8BD]">
                {t("labGrownDiamonds")}
              </Link>
            </li>
            <li>
              <Link href="/wishlist" className="transition-colors hover:text-[#E7D8BD]">
                {t("savedWishlist")}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E7D8BD]">{t("learn")}</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-white/65">
            <li>
              <Link href="/education" className="transition-colors hover:text-[#E7D8BD]">
                {t("educationHub")}
              </Link>
            </li>
            <li>
              <Link href="/education/4cs" className="transition-colors hover:text-[#E7D8BD]">
                {t("fourCs")}
              </Link>
            </li>
            <li>
              <Link href="/education/natural-vs-lab" className="transition-colors hover:text-[#E7D8BD]">
                {t("naturalVsLab")}
              </Link>
            </li>
            <li>
              <Link href="/education/shapes" className="transition-colors hover:text-[#E7D8BD]">
                {t("diamondShapes")}
              </Link>
            </li>
            <li>
              <Link href="/education/reading-a-certificate" className="transition-colors hover:text-[#E7D8BD]">
                {t("readingCertificate")}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E7D8BD]">{t("customerCare")}</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-white/65">
            <li>
              <Link href="/contact" className="transition-colors hover:text-[#E7D8BD]">
                {t("contactShowroom")}
              </Link>
            </li>
            <li>
              <Link href="/order-tracking" className="transition-colors hover:text-[#E7D8BD]">
                {t("trackOrder")}
              </Link>
            </li>
            <li>
              <Link href="/faq" className="transition-colors hover:text-[#E7D8BD]">
                {t("faq")}
              </Link>
            </li>
            <li>
              <Link href="/shipping" className="transition-colors hover:text-[#E7D8BD]">
                {t("shippingDelivery")}
              </Link>
            </li>
            <li>
              <Link href="/returns" className="transition-colors hover:text-[#E7D8BD]">
                {t("returnsPolicy")}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom Legal Row */}
      <div className="border-t border-white/15 bg-[#162C26] py-6">
        <div className="page flex flex-col gap-3 text-xs text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>
              © <CurrentYear /> {site.legalName || site.name}. {t("allRightsReserved")}
            </span>
            {site.gstin && <span>GSTIN: {site.gstin}</span>}
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/privacy" className="transition-colors hover:text-[#E7D8BD]">
              {t("privacy")}
            </Link>
            <Link href="/terms" className="transition-colors hover:text-[#E7D8BD]">
              {t("terms")}
            </Link>
            <Link href="/returns" className="transition-colors hover:text-[#E7D8BD]">
              {t("refundsReturns")}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;