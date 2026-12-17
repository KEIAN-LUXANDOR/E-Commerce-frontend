import { CLARITIES, COLORS } from "@/lib/catalog/labels";
import { useTranslations } from "next-intl";
import type { Clarity, DiamondColor } from "@/lib/types/product";
import { cn } from "@/lib/utils";

type ScaleItem = { value: string; label: string; band: string; tint: string };

/** Icy white (D) to a soft warm tint (M). */
const COLOUR_TINTS = ["#FFFFFF", "#FEFEFB", "#FCFBF5", "#FAF7EC", "#F8F3E2", "#F6EED7", "#F3E8CB", "#F0E1BE", "#ECD9AF", "#E8D09F"];
/** Clean (FL) to visibly included (I3). */
const CLARITY_TINTS = ["#FFFFFF", "#FDFDFE", "#FAFBFC", "#F6F8FA", "#F1F4F7", "#ECEFF3", "#E5E9EE", "#DDE2E8", "#D3D9E0", "#C8CFD8", "#BCC4CE"];

function clarityBand(value: Clarity, t: ReturnType<typeof useTranslations>): string {
  if (value === "FL" || value === "IF") return t("clarityBandFlawless");
  if (value.startsWith("VVS")) return t("clarityBandVvs");
  if (value.startsWith("VS")) return t("clarityBandVs");
  if (value.startsWith("SI")) return t("clarityBandSi");
  return t("clarityBandIncluded");
}

function colourVerdict(color: DiamondColor, t: ReturnType<typeof useTranslations>): string {
  const group = COLORS.find((c) => c.value === color)?.group;
  if (group === "Colourless") return t("looksIceWhite");
  if (group === "Near colourless") return t("looksWhite");
  return t("warmTint");
}

function clarityVerdict(clarity: Clarity, t: ReturnType<typeof useTranslations>): string {
  const band = clarityBand(clarity, t);
  if (band === t("clarityBandFlawless")) return t("clarityFlawless");
  if (band === t("clarityBandVvs")) return t("clarityVvs");
  if (band === t("clarityBandVs")) return t("clarityVs");
  if (clarity === "SI1") return t("claritySi1");
  return t("clarityIncluded");
}

/** Colour and clarity scales with this diamond's grade pinned, so shoppers see where it sits. */
export function GradeScales({ color, clarity }: { color: DiamondColor; clarity: Clarity }) {
  const t = useTranslations("Customer.Components");
  return (
    <div className="space-y-6">
      <Scale
        scaleLabel={t("scale")}
        thisDiamondLabel={t("thisDiamond")}
        thisOneLabel={t("thisOne")}
        whatMeansLabel={t("whatMeans")}
        thisDiamondA11y={t("thisDiamondA11y")}
        title={t("colour")}
        selected={color}
        selectedBand={colorGroupLabel(COLORS.find((c) => c.value === color)?.group ?? "", t)}
        verdict={colourVerdict(color, t)}
        note={t("noteColourScale")}
        items={COLORS.map((c, i) => ({ value: c.value, label: c.label, band: shortColourBand(c.group, t), tint: COLOUR_TINTS[i] ?? "#FFFFFF" }))}
      />
      <Scale
        scaleLabel={t("scale")}
        thisDiamondLabel={t("thisDiamond")}
        thisOneLabel={t("thisOne")}
        whatMeansLabel={t("whatMeans")}
        thisDiamondA11y={t("thisDiamondA11y")}
        title={t("clarity")}
        selected={clarity}
        selectedBand={clarityMeaningLabel(clarity, t)}
        verdict={clarityVerdict(clarity, t)}
        note={t("noteClarityScale")}
        items={CLARITIES.map((c, i) => ({ value: c.value, label: c.label, band: clarityBand(c.value, t), tint: CLARITY_TINTS[i] ?? "#FFFFFF" }))}
      />
    </div>
  );
}

function colorGroupLabel(group: string, t: ReturnType<typeof useTranslations>): string {
  if (group === "Colourless") return t("colourGroupColourless");
  if (group === "Near colourless") return t("colourGroupNearColourless");
  return t("colourGroupFaintColour");
}

function shortColourBand(group: string, t: ReturnType<typeof useTranslations>): string {
  if (group === "Colourless") return t("colourGroupColourless");
  if (group === "Near colourless") return t("colourGroupNearColourless");
  return t("colourGroupFaint");
}

function clarityMeaningLabel(clarity: Clarity, t: ReturnType<typeof useTranslations>): string {
  if (clarity === "FL") return t("clarityMeaningFlawless");
  if (clarity === "IF") return t("clarityMeaningInternallyFlawless");
  if (clarity.startsWith("VVS")) return t("clarityMeaningVvs");
  if (clarity.startsWith("VS")) return t("clarityMeaningVs");
  if (clarity.startsWith("SI")) return t("clarityMeaningSi");
  return t("clarityMeaningIncluded");
}

/** Consecutive items that share a band, e.g. D–F "Colourless" → one label spanning 3 columns. */
function bandsOf(items: ScaleItem[]): { band: string; span: number }[] {
  const out: { band: string; span: number }[] = [];
  for (const item of items) {
    const last = out[out.length - 1];
    if (last && last.band === item.band) last.span += 1;
    else out.push({ band: item.band, span: 1 });
  }
  return out;
}

function Scale({
  title,
  scaleLabel,
  thisDiamondLabel,
  thisOneLabel,
  whatMeansLabel,
  thisDiamondA11y,
  selected,
  selectedBand,
  verdict,
  note,
  items,
}: {
  title: string;
  scaleLabel: string;
  thisDiamondLabel: string;
  thisOneLabel: string;
  whatMeansLabel: string;
  thisDiamondA11y: string;
  selected: string;
  selectedBand: string;
  verdict: string;
  note: string;
  items: ScaleItem[];
}) {
  const columns = { gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` };
  const thisBand = items.find((i) => i.value === selected)?.band;

  return (
    <figure className="rounded-2xl border border-line bg-white p-5">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate">{title} {scaleLabel}</span>
        <span className="text-sm text-slate">
          <span className="mr-1">{thisDiamondLabel}</span> <strong className="font-serif text-lg font-medium text-ink">{selected}</strong>
          {selectedBand && <span className="text-slate"> · {selectedBand}</span>}
        </span>
      </figcaption>

      {/* Pin above this diamond's grade */}
      <div className="mt-4 grid" style={columns} aria-hidden>
        {items.map((item) => (
          <div key={item.value} className="flex justify-center">
            {item.value === selected && (
              <span className="flex flex-col items-center">
                <span className="whitespace-nowrap rounded-full bg-ink px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">{thisOneLabel}</span>
                <span className="h-0 w-0 border-x-[5px] border-t-[6px] border-x-transparent border-t-ink" />
              </span>
            )}
          </div>
        ))}
      </div>

      {/* The scale itself */}
      <ol className="mt-1 grid overflow-hidden rounded-xl border border-line-dark/70" style={columns}>
        {items.map((item, i) => {
          const isThis = item.value === selected;
          return (
            <li
              key={item.value}
              aria-current={isThis ? "true" : undefined}
              style={{ backgroundColor: item.tint }}
              className={cn(
                "relative px-0 py-3 text-center",
                i > 0 && "border-l border-line",
                isThis && "z-10 ring-2 ring-inset ring-ink",
              )}
            >
              <span className={cn("block text-[9px] font-medium tracking-tight min-[400px]:text-[11px] sm:text-sm sm:tracking-normal", isThis ? "text-ink" : "text-ink-secondary")}>{item.label}</span>
              {isThis && <span className="sr-only"> {thisDiamondA11y}</span>}
            </li>
          );
        })}
      </ol>

      {/* Grade bands */}
      <div className="mt-2 grid gap-x-1" style={columns}>
        {bandsOf(items).map((b) => (
          <span
            key={b.band}
            style={{ gridColumn: `span ${b.span} / span ${b.span}` }}
            className={cn(
              "border-t pt-1.5 text-center text-[10px] leading-tight sm:text-xs",
              b.band === thisBand ? "border-ink font-semibold text-ink" : "border-line-dark text-slate",
            )}
          >
            {b.band}
          </span>
        ))}
      </div>

      <p className="mt-4 rounded-xl bg-[#F5F0E8]/70 px-4 py-3 text-sm text-ink">
        <span className="font-serif text-base italic">{whatMeansLabel} </span>
        {verdict}
      </p>
      <p className="mt-2 text-xs leading-relaxed text-slate">{note}</p>
    </figure>
  );
}
