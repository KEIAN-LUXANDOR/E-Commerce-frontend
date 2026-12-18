
"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import {
  Image as ImageIcon,
  RotateCcw,
  SlidersHorizontal,
  Truck,
} from "lucide-react";

import { useListing } from "@/components/catalog/ListingState";
import { Dialog } from "@/components/ui/dialog";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { buttonVariants } from "@/components/ui/button";
import { countActiveFilters } from "@/lib/catalog/query";
import { cn } from "@/lib/utils";

import { COLOR_VALUES, FANCY_COLOR_VALUES } from "@/lib/types/product";
import type {
  Clarity,
  Cut,
  Finish,
  Fluorescence,
  Lab,
} from "@/lib/types/product";

const CLARITIES: readonly Clarity[] = [
  "FL", "IF", "VVS1", "VVS2", "VS1", "VS2", "SI1", "SI2", "I1", "I2", "I3",
];

const LABS: readonly Lab[] = ["GIA", "IGI", "HRD"];

const CUTS: readonly Cut[] = [
  "IDEAL", "EXCELLENT", "VERY_GOOD", "GOOD", "FAIR",
];

const FINISHES: readonly Finish[] = [
  "EXCELLENT", "VERY_GOOD", "GOOD", "FAIR",
];

const FLUORESCENCE: readonly Fluorescence[] = [
  "NONE", "FAINT", "MEDIUM", "STRONG", "VERY_STRONG",
];

function formatChoice(value: string) {
  return value
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatNumber(value: number, decimals: number) {
  return decimals > 0 ? value.toFixed(decimals) : String(Math.round(value));
}

function FilterChip({
  active,
  children,
  onClick,
  className,
}: {
  active: boolean;
  children: ReactNode;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] focus-visible:ring-offset-2",
        active
          ? "border-ink bg-ink text-white shadow-sm"
          : "border-line bg-white text-ink-secondary hover:border-brand-accent hover:bg-[var(--brand-accent-muted)] hover:text-ink",
        className,
      )}
    >
      {children}
    </button>
  );
}

function ChoiceGroup<T extends string>({
  label,
  values,
  selected,
  onToggle,
  formatLabel = formatChoice,
}: {
  label: string;
  values: readonly T[];
  selected: readonly T[];
  onToggle: (value: T) => void;
  formatLabel?: (value: T) => string;
}) {
  return (
    <div className="min-w-0">
      <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-accent">
        {label}
      </p>

      <div className="flex flex-wrap gap-2">
        {values.map((value) => (
          <FilterChip
            key={value}
            active={selected.includes(value)}
            onClick={() => onToggle(value)}
          >
            {formatLabel(value)}
          </FilterChip>
        ))}
      </div>
    </div>
  );
}

interface NumberRangeFilterProps {
  label: string;
  unit: string;
  minValue?: number;
  maxValue?: number;
  domainMax: number;
  step: number;
  decimals: number;
  storageFactor?: number;
  onApply: (minimum?: number, maximum?: number) => void;
}

function NumberRangeFilter({
  label,
  unit,
  minValue,
  maxValue,
  domainMax,
  step,
  decimals,
  storageFactor = 1,
  onApply,
}: NumberRangeFilterProps) {
  const t = useTranslations("Customer.Catalog");
  const [minimum, setMinimum] = useState(
    minValue === undefined
      ? ""
      : formatNumber(minValue / storageFactor, decimals),
  );

  const [maximum, setMaximum] = useState(
    maxValue === undefined
      ? ""
      : formatNumber(maxValue / storageFactor, decimals),
  );

  const [error, setError] = useState<string | null>(null);
  const [activeThumb, setActiveThumb] = useState<"min" | "max">("max");

  // When the filter values change from outside (URL, "clear all"), reset the boxes during render
  // (derived state, no effect needed)
  const sourceKey = `${minValue ?? ""}|${maxValue ?? ""}|${storageFactor}|${decimals}`;
  const [syncedKey, setSyncedKey] = useState(sourceKey);
  if (syncedKey !== sourceKey) {
    setSyncedKey(sourceKey);
    setMinimum(minValue === undefined ? "" : formatNumber(minValue / storageFactor, decimals));
    setMaximum(maxValue === undefined ? "" : formatNumber(maxValue / storageFactor, decimals));
    setError(null);
  }

  const parsedMinimum =
    minimum.trim() === "" ? undefined : Number(minimum);

  const parsedMaximum =
    maximum.trim() === "" ? undefined : Number(maximum);

  const sliderMax = Math.max(
    domainMax,
    parsedMinimum !== undefined && Number.isFinite(parsedMinimum)
      ? parsedMinimum
      : domainMax,
    parsedMaximum !== undefined && Number.isFinite(parsedMaximum)
      ? parsedMaximum
      : domainMax,
  );

  const lowerValue = Math.min(
    sliderMax,
    Math.max(
      0,
      parsedMinimum !== undefined && Number.isFinite(parsedMinimum)
        ? parsedMinimum
        : 0,
    ),
  );

  const upperValue = Math.max(
    lowerValue,
    Math.min(
      sliderMax,
      parsedMaximum !== undefined && Number.isFinite(parsedMaximum)
        ? parsedMaximum
        : sliderMax,
    ),
  );

  const rangeWidth = Math.max(sliderMax, 1);
  const selectedLeft = (lowerValue / rangeWidth) * 100;
  const selectedWidth = ((upperValue - lowerValue) / rangeWidth) * 100;

  function handleMinimumSlider(value: number) {
    const next = Math.min(value, upperValue);
    setMinimum(next <= 0 ? "" : formatNumber(next, decimals));
    setError(null);
  }

  function handleMaximumSlider(value: number) {
    const next = Math.max(value, lowerValue);
    setMaximum(
      next >= sliderMax ? "" : formatNumber(next, decimals),
    );
    setError(null);
  }

  function handleApply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const min = minimum.trim() === "" ? undefined : Number(minimum);
    const max = maximum.trim() === "" ? undefined : Number(maximum);

    if (
      (min !== undefined && (!Number.isFinite(min) || min < 0)) ||
      (max !== undefined && (!Number.isFinite(max) || max < 0))
    ) {
      setError(t("validNonNegative"));
      return;
    }

    if (min !== undefined && max !== undefined && max < min) {
      setError(t("maxGreaterMin"));
      return;
    }

    const toStoredValue = (value: number | undefined) => {
      if (value === undefined) return undefined;

      return storageFactor === 1
        ? Number(value.toFixed(decimals))
        : Math.round(value * storageFactor);
    };

    onApply(toStoredValue(min), toStoredValue(max));
    setError(null);
  }

  return (
    <div className="min-w-0">
      <p className="mb-1 text-[11px] text-slate">
        {t("adjustRange")}
      </p>

      <div className="relative mx-1 mb-4 mt-3 h-7">
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-line" />

        <div
          className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-brand-accent"
          style={{
            left: `${selectedLeft}%`,
            width: `${selectedWidth}%`,
          }}
        />

        <input
          className="catalog-range-input"
          type="range"
          min={0}
          max={upperValue}
          step={step}
          value={lowerValue}
          onChange={(event) =>
            handleMinimumSlider(Number(event.currentTarget.value))
          }
          onFocus={() => setActiveThumb("min")}
          onPointerDown={() => setActiveThumb("min")}
          aria-label={`${t("min")} ${label}`}
          aria-valuetext={`${lowerValue} ${unit}`}
          style={{ zIndex: activeThumb === "min" ? 6 : 4 }}
        />

        <input
          className="catalog-range-input"
          type="range"
          min={lowerValue}
          max={sliderMax}
          step={step}
          value={upperValue}
          onChange={(event) =>
            handleMaximumSlider(Number(event.currentTarget.value))
          }
          onFocus={() => setActiveThumb("max")}
          onPointerDown={() => setActiveThumb("max")}
          aria-label={`${t("max")} ${label}`}
          aria-valuetext={`${upperValue} ${unit}`}
          style={{ zIndex: activeThumb === "max" ? 6 : 5 }}
        />
      </div>

      <form onSubmit={handleApply}>
        <div className="grid grid-cols-2 gap-2">
          <label className="min-w-0">
            <span className="mb-1.5 block text-[11px] text-slate">
              {t("min")} ({unit})
            </span>

            <input
              type="number"
              min="0"
              step={step}
              inputMode={decimals > 0 ? "decimal" : "numeric"}
              value={minimum}
              onChange={(event) => {
                setMinimum(event.target.value);
                setError(null);
              }}
              placeholder={t("any")}
              className="h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink outline-none transition-colors placeholder:text-muted focus:border-brand-accent focus:ring-2 focus:ring-[rgba(31,58,50,0.15)]"
            />
          </label>

          <label className="min-w-0">
            <span className="mb-1.5 block text-[11px] text-slate">
              {t("max")} ({unit})
            </span>

            <input
              type="number"
              min="0"
              step={step}
              inputMode={decimals > 0 ? "decimal" : "numeric"}
              value={maximum}
              onChange={(event) => {
                setMaximum(event.target.value);
                setError(null);
              }}
              placeholder={t("any")}
              className="h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink outline-none transition-colors placeholder:text-muted focus:border-brand-accent focus:ring-2 focus:ring-[rgba(31,58,50,0.15)]"
            />
          </label>
        </div>

        <button
          type="submit"
          className={cn(
            buttonVariants({ variant: "secondary", size: "sm" }),
            "mt-3 w-full rounded-lg",
          )}
        >
          {t("applyRange")}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-2 text-xs text-out">
          {error}
        </p>
      )}

      <style jsx global>{`
        .catalog-range-input {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 28px;
          margin: 0;
          appearance: none;
          background: transparent;
          pointer-events: none;
          outline: none;
        }

        .catalog-range-input::-webkit-slider-runnable-track {
          height: 6px;
          background: transparent;
        }

        .catalog-range-input::-moz-range-track {
          height: 6px;
          background: transparent;
        }

        .catalog-range-input::-webkit-slider-thumb {
          appearance: none;
          pointer-events: auto;
          width: 16px;
          height: 16px;
          margin-top: -5px;
          border: 3px solid white;
          border-radius: 9999px;
          background: #1f3a32;
          box-shadow: 0 0 0 1px #1f3a32, 0 2px 6px rgba(43, 45, 49, 0.14);
          cursor: grab;
        }

        .catalog-range-input::-moz-range-thumb {
          pointer-events: auto;
          width: 11px;
          height: 11px;
          border: 3px solid white;
          border-radius: 9999px;
          background: #1f3a32;
          box-shadow: 0 0 0 1px #1f3a32, 0 2px 6px rgba(43, 45, 49, 0.14);
          cursor: grab;
        }

        .catalog-range-input:focus-visible::-webkit-slider-thumb {
          box-shadow: 0 0 0 3px rgba(31, 58, 50, 0.22);
        }

        .catalog-range-input:focus-visible::-moz-range-thumb {
          box-shadow: 0 0 0 3px rgba(31, 58, 50, 0.22);
        }
      `}</style>
    </div>
  );
}

function FilterControls({ compact = false }: { compact?: boolean }) {
  const t = useTranslations("Customer.Catalog");
  const { query, update, clearAll, isPending } = useListing();

  const selectedColors = query.color ?? [];
  const selectedFancyColors = query.fancyColor ?? [];
  const selectedClarities = query.clarity ?? [];
  const selectedLabs = query.lab ?? [];
  const selectedCuts = query.cut ?? [];
  const selectedPolish = query.polish ?? [];
  const selectedSymmetry = query.symmetry ?? [];
  const selectedFluorescence = query.fluorescence ?? [];

  const activeCount = countActiveFilters(query);

  function toggleValue<T extends string>(
    current: readonly T[],
    value: T,
  ): T[] | undefined {
    const next = current.includes(value)
      ? current.filter((item) => item !== value)
      : [...current, value];

    return next.length ? next : undefined;
  }

  return (
    <div
      className={cn(
        "min-w-0 bg-white",
        compact
          ? "rounded-xl"
          : "rounded-2xl border border-line shadow-sm",
      )}
    >
      <div
        className={cn(
          "flex items-center justify-between gap-3 border-b border-line px-4 py-4",
          compact && "px-0 pt-0",
        )}
      >
        {!compact ? (
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-[var(--brand-accent-muted)] text-brand-accent">
              <SlidersHorizontal className="size-4" aria-hidden="true" />
            </div>

            <div className="min-w-0">
              <h2 className="font-serif text-lg font-medium text-ink">
                {t("refineSelection")}
              </h2>
              <p className="mt-0.5 text-[11px] text-slate">
                {t("findRightDiamond")}
              </p>
            </div>
          </div>
        ) : (
          <div>
            <p className="text-xs font-semibold text-ink">{t("yourFilters")}</p>
            <p className="mt-0.5 text-[11px] text-slate">
              {activeCount} {t("active")}
            </p>
          </div>
        )}

        {activeCount > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg px-2 text-[11px] font-semibold text-brand-accent transition-colors hover:bg-[var(--brand-accent-muted)] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)]"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            {t("reset")}
          </button>
        )}
      </div>

      {isPending && (
        <p
          role="status"
          className="border-b border-line px-4 py-2 text-[11px] text-brand-accent"
        >
          {t("updatingDiamonds")}
        </p>
      )}

      <Accordion
        type="multiple"
        defaultValue={["carat", "price"]}
        className="px-4"
      >
        <AccordionItem value="carat" className="border-line">
          <AccordionTrigger className="py-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)]">
            {t("caratWeight")}
          </AccordionTrigger>

          <AccordionContent>
            <NumberRangeFilter
              label="carat weight"
              unit="ct"
              minValue={query.minCarat}
              maxValue={query.maxCarat}
              domainMax={10}
              step={0.01}
              decimals={2}
              onApply={(minimum, maximum) =>
                update({
                  minCarat: minimum,
                  maxCarat: maximum,
                })
              }
            />
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="price" className="border-line">
          <AccordionTrigger className="py-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)]">
            {t("priceRange")}
          </AccordionTrigger>

          <AccordionContent>
            <NumberRangeFilter
              label="price"
              unit="$"
              minValue={query.minPrice}
              maxValue={query.maxPrice}
              domainMax={10_000_000}
              step={1_000}
              decimals={0}
              storageFactor={100}
              onApply={(minimum, maximum) =>
                update({
                  minPrice: minimum,
                  maxPrice: maximum,
                })
              }
            />
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="colour" className="border-line">
          <AccordionTrigger className="py-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)]">
            {t("diamondColour")}
          </AccordionTrigger>

          <AccordionContent>
            <div className="space-y-4">
              <ChoiceGroup
                label={t("colourGrade")}
                values={COLOR_VALUES}
                selected={selectedColors}
                onToggle={(value) =>
                  update({ color: toggleValue(selectedColors, value), fancyColor: undefined })
                }
              />
              <ChoiceGroup
                label={t("fancyColour")}
                values={FANCY_COLOR_VALUES}
                selected={selectedFancyColors}
                formatLabel={(value) => t("fancyColours." + value)}
                onToggle={(value) =>
                  update({ fancyColor: toggleValue(selectedFancyColors, value), color: undefined })
                }
              />
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="clarity" className="border-line">
          <AccordionTrigger className="py-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)]">
            {t("clarityGrade")}
          </AccordionTrigger>

          <AccordionContent>
            <ChoiceGroup
              label={t("selectClarity")}
              values={CLARITIES}
              selected={selectedClarities}
              onToggle={(value) =>
                update({
                  clarity: toggleValue(selectedClarities, value),
                })
              }
            />
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="advanced" className="border-line">
          <AccordionTrigger className="py-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)]">
            {t("advancedFilters")}
          </AccordionTrigger>

          <AccordionContent>
            <div className="space-y-5">
              <ChoiceGroup
                label={t("certificationLab")}
                values={LABS}
                selected={selectedLabs}
                onToggle={(value) =>
                  update({
                    lab: toggleValue(selectedLabs, value),
                  })
                }
              />

              <ChoiceGroup
                label={t("cutGrade")}
                values={CUTS}
                selected={selectedCuts}
                onToggle={(value) =>
                  update({
                    cut: toggleValue(selectedCuts, value),
                  })
                }
              />

              <ChoiceGroup
                label={t("polish")}
                values={FINISHES}
                selected={selectedPolish}
                onToggle={(value) =>
                  update({
                    polish: toggleValue(selectedPolish, value),
                  })
                }
              />

              <ChoiceGroup
                label={t("symmetry")}
                values={FINISHES}
                selected={selectedSymmetry}
                onToggle={(value) =>
                  update({
                    symmetry: toggleValue(selectedSymmetry, value),
                  })
                }
              />

              <ChoiceGroup
                label={t("fluorescence")}
                values={FLUORESCENCE}
                selected={selectedFluorescence}
                onToggle={(value) =>
                  update({
                    fluorescence: toggleValue(
                      selectedFluorescence,
                      value,
                    ),
                  })
                }
              />

              <div>
                <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-accent">
                  {t("availability")}
                </p>

                <div className="flex flex-wrap gap-2">
                  <FilterChip
                    active={query.quickShip === true}
                    onClick={() =>
                      update({
                        quickShip: query.quickShip ? undefined : true,
                      })
                    }
                  >
                    <Truck className="size-3.5" aria-hidden="true" />
                    {t("quickShip")}
                  </FilterChip>

                  <FilterChip
                    active={query.withImage === true}
                    onClick={() =>
                      update({
                        withImage: query.withImage ? undefined : true,
                      })
                    }
                  >
                    <ImageIcon className="size-3.5" aria-hidden="true" />
                    {t("withImages")}
                  </FilterChip>
                </div>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}

export function FilterPanel() {
  const t = useTranslations("Customer.Catalog");
  const { query, totalItems } = useListing();
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeCount = countActiveFilters(query);

  return (
    <>
      <div className="min-w-0">
        <div className="mb-4 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={mobileOpen}
            className={cn(
              buttonVariants({ variant: "secondary", size: "default" }),
              "w-full justify-between rounded-xl normal-case tracking-normal",
            )}
          >
            <span className="inline-flex items-center gap-2">
              <SlidersHorizontal
                className="size-4 text-brand-accent"
                aria-hidden="true"
              />
              {t("filters")}
            </span>

            <span className="inline-flex items-center gap-2">
              {activeCount > 0 && (
                <span className="grid size-6 place-items-center rounded-full bg-ink text-[11px] font-semibold text-white">
                  {activeCount}
                </span>
              )}

              <span className="text-[11px] text-slate">
                {t("refineResults")}
              </span>
            </span>
          </button>
        </div>

        {/* Natural height: the panel grows with expanded filters. */}
        <aside className="hidden min-w-0 lg:sticky lg:top-24 lg:block">
          <FilterControls />
        </aside>
      </div>

      <Dialog
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        title={t("refineDiamonds")}
        side="left"
        footer={
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className={cn(
              buttonVariants({ variant: "default", size: "lg" }),
              "w-full",
            )}
          >
            {t("viewDiamonds", { count: (totalItems ?? 0).toLocaleString() })}
          </button>
        }
      >
        <FilterControls compact />
      </Dialog>
    </>
  );
}

export default FilterPanel;
