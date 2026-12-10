import { createFileRoute } from '@tanstack/react-router';
import { product } from '@salla.sa/twilight-theme-engine/api/product';
import { Home } from '@salla.sa/twilight-theme-engine/routes/home';
import type { HomeLoaderData } from '@salla.sa/twilight-theme-engine/routes/home';
import { HomeSkeleton } from '@salla.sa/twilight-theme-engine/skeleton';
import { getTwilightContext, withHead } from '@salla.sa/twilight-theme-engine/tanstack';
import {
  resolveNoraProductsListParams,
  type NoraProductsSliderData,
} from '../components/home/NoraProductsSlider';

/**
 * Prefetches product lists for `nora-products-slider` home blocks during SSR so
 * client hydration reads directly from the dehydrated React Query cache without
 * triggering cross-origin browser `fetch` calls on preview origins.
 */
async function prefetchNoraProductBlocks(data: HomeLoaderData): Promise<void> {
  if (typeof window !== 'undefined') return;

  try {
    const { queryClient } = getTwilightContext();
    if (!queryClient) return;

    const components = Array.isArray(data.components) ? data.components : [];
    const seen = new Set<string>();
    const tasks: Array<Promise<unknown>> = [];

    const enqueue = (params: {
      source: Parameters<typeof product.queries.list>[0]['source'];
      sourceValue?: number[];
      perPage: number;
    }) => {
      const key = JSON.stringify(params);
      if (seen.has(key)) return;
      seen.add(key);
      tasks.push(
        queryClient.prefetchQuery({
          ...product.queries.list(params),
          staleTime: 5 * 60_000,
        }),
      );
    };

    for (const block of components) {
      const rawPath = typeof block?.path === 'string' ? block.path.replace(/^home\./, '') : '';
      if (rawPath === 'nora-products-slider') {
        const blockConfig = (
          'data' in block && block.data && typeof block.data === 'object' ? block.data : block
        ) as NoraProductsSliderData;
        const { listParams, limit } = resolveNoraProductsListParams(blockConfig);
        enqueue(listParams);
        if (listParams.source !== 'latest') {
          enqueue({ source: 'latest', perPage: limit });
        }
      }
    }

    // Always warm the default latest catalog slice for fallback/preview blocks
    enqueue({ source: 'latest', perPage: 8 });

    await Promise.allSettled(tasks);
  } catch {
    // Never fail SSR page render if optional product prefetch fails
  }
}

/**
 * Home (index) route configuration.
 * Loads page data via loader and prefetches NORA product slider queries on SSR.
 */
export const Route = createFileRoute('/{-$locale}/')({
  loader: async ({ params }): Promise<HomeLoaderData> => {
    const data = await Home.loader({ locale: params.locale });
    await prefetchNoraProductBlocks(data);
    return data;
  },
  head: withHead(Home),
  pendingComponent: () => <HomeSkeleton />,
  component: HomeComponent,
});

function HomeComponent() {
  const data: HomeLoaderData = Route.useLoaderData();
  return <Home.Component {...data} />;
}
