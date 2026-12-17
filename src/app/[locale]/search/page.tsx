import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getProducts } from "@/lib/api/products";
import { parseShopParams, toApiSearch } from "@/lib/catalog/query";
import { parseDiamondSearchText } from "@/lib/catalog/search-text";
import { ListingToolbar } from "@/components/catalog/ListingToolbar";
import { ListingProvider, ListingResults, ListingState } from "@/components/catalog/ListingState";
import { ProductGrid } from "@/components/catalog/ProductGrid";
import { ProductTable } from "@/components/catalog/ProductTable";
import { Pagination } from "@/components/catalog/Pagination";
import { SearchBox } from "@/components/layout/SearchBox";
import { Button } from "@/components/ui/button";
import { Sparkles, ArrowRight } from "lucide-react";

interface SearchPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function SearchPage(props: SearchPageProps) {
  const t = await getTranslations("Customer.Pages");
  return (
    <Suspense
      fallback={
        <div className="page py-8 sm:py-12" aria-busy="true">
          <p className="eyebrow">{t("searchDiamonds")}</p>
          <p role="status" className="mt-1 text-sm text-slate">{t("loadingSearch")}</p>
        </div>
      }
    >
      <SearchResultsPage {...props} />
    </Suspense>
  );
}

const POPULAR_SEARCH_SUGGESTIONS = [
  { key: "searchSuggestionRound", href: "/search?q=1+ct+round" },
  { key: "searchSuggestionOval", href: "/search?q=oval+F+VVS1" },
  { key: "searchSuggestionLabEmerald", href: "/diamonds/lab-grown?shape=EMERALD" },
  { key: "searchSuggestionNatural", href: "/diamonds/natural" },
  { key: "searchSuggestionFlawless", href: "/search?q=D+colour+flawless" },
  { key: "searchSuggestionQuickShip", href: "/diamonds?quickShip=1" },
] as const;

async function SearchResultsPage({ searchParams }: SearchPageProps) {
  const t = await getTranslations("Customer.Pages");
  const rawSearch = await searchParams;
  
  const rawQ = typeof rawSearch.q === "string" ? rawSearch.q.trim() : "";
  const parsedFromText = rawQ ? parseDiamondSearchText(rawQ) : {};
  
  const { query: baseFilters, view } = parseShopParams(rawSearch);
  
  const mergedFilters = {
    ...baseFilters,
    ...parsedFromText,
    q: parsedFromText.q ?? baseFilters.q,
  };

  const apiQueryString = toApiSearch(mergedFilters);

  let pageData = null;
  let loadError: string | null = null;

  try {
    pageData = await getProducts(apiQueryString);
  } catch (err) {
    loadError = err instanceof Error ? err.message : t("searchLoadError");
  }

  const hasItems = pageData && pageData.items.length > 0;

  return (
    <ListingProvider
      query={mergedFilters}
      view={view}
      basePath="/search"
      totalItems={pageData?.totalItems ?? 0}
    >
      <div className="page py-8 sm:py-12 space-y-8">
        <div className="border-b border-line pb-6 space-y-4">
          <p className="eyebrow">{t("searchCatalogue")}</p>
          <h1 className="text-2xl sm:text-3xl font-serif font-medium text-ink">
            {rawQ ? t("searchResultsFor", { query: rawQ }) : t("searchDiamonds")}
          </h1>
          <div className="max-w-md">
            <SearchBox />
          </div>
        </div>

        <ListingToolbar total={pageData?.totalItems ?? 0} />

        <ListingResults>
          {loadError ? (
            <ListingState kind="error" message={loadError} resetHref="/diamonds" />
          ) : !hasItems ? (
            <div className="rounded-2xl border border-line bg-surface p-8 sm:p-12 space-y-6 max-w-2xl mx-auto mt-8 text-center shadow-xs">
              <div className="space-y-2">
                <h2 className="text-xl font-serif font-medium text-ink">{t("noMatchingDiamonds")}</h2>
                <p className="text-xs text-slate leading-relaxed max-w-md mx-auto">
                  {t("searchNoMatchesDescription")}
                </p>
              </div>

              <div className="pt-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink mb-3 flex items-center justify-center gap-1.5">
                  <Sparkles className="size-3.5 text-brand-accent" />
                  {t("popularDiamondSearches")}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {POPULAR_SEARCH_SUGGESTIONS.map((tag) => (
                    <Link
                      key={tag.key}
                      href={tag.href}
                      className="rounded-lg border border-line bg-stone px-3.5 py-2 text-xs font-medium text-ink hover:border-slate hover:bg-surface transition-all shadow-2xs"
                    >
                      {t(tag.key)}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-line/60">
                <Link href="/diamonds">
                  <Button size="lg" className="shadow-md" rightIcon={<ArrowRight className="size-4" />}>
                    {t("browseFullCatalogue")}
                  </Button>
                </Link>
              </div>
            </div>
          ) : view === "list" ? (
            <ProductTable products={pageData?.items ?? []} />
          ) : (
            <ProductGrid products={pageData?.items ?? []} />
          )}
        </ListingResults>

        {pageData && pageData.totalPages > 1 && (
          <Pagination
            basePath="/search"
            query={mergedFilters}
            view={view}
            totalPages={pageData.totalPages}
          />
        )}
      </div>
    </ListingProvider>
  );
}