import { Award, ShieldCheck, Truck, Sparkles, CheckCircle2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Marquee } from "@/components/ui/marquee";

export function EditorialMarqueeRibbon() {
  const t = useTranslations("HomePage");
  const credentials = [
    { icon: Award, label: t("trustGia") },
    { icon: Award, label: t("trustIgi") },
    { icon: ShieldCheck, label: t("trustConflictFree") },
    { icon: Sparkles, label: t("trustVideoInspection") },
    { icon: Truck, label: t("trustIndiaDelivery") },
    { icon: CheckCircle2, label: t("trustReturns") },
    { icon: ShieldCheck, label: t("trustShowroom") },
  ];

  return (
    <div className="border-y border-line bg-stone/40 py-3.5 overflow-hidden">
      <Marquee speed={40} className="[--gap:3rem]">
        {credentials.map((cred, idx) => {
          const Icon = cred.icon;
          return (
            <div
              key={idx}
              className="flex items-center gap-2.5 text-xs font-medium tracking-wider uppercase text-slate select-none"
            >
              <div className="size-6 rounded-full bg-surface border border-line grid place-items-center text-loupe">
                <Icon className="size-3.5" />
              </div>
              <span className="font-mono text-[11px] text-ink">{cred.label}</span>
              <span className="text-line-dark font-serif px-2">·</span>
            </div>
          );
        })}
      </Marquee>
    </div>
  );
}
