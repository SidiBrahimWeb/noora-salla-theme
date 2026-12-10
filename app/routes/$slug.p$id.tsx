import { createFileRoute } from '@tanstack/react-router';
import { Product } from '@salla.sa/twilight-theme-engine/routes/product';
import type { ProductPageProps } from '@salla.sa/twilight-theme-engine/routes/product';
import { ProductPendingPreview } from '@salla.sa/twilight-theme-engine/skeleton';
import { ProductPageView } from '../components/product/ProductPageView';
import { redirectHomeIfNotFound } from '../lib/productNotFound';
import { extendProductHead, withThemeHead } from '../lib/seoHead';
import type { SallaProduct } from '../lib/types';

export const Route = createFileRoute('/{-$locale}/$slug/p{$id}')({
  loader: async ({ params, preload }): Promise<ProductPageProps> => {
    try {
      if (typeof window !== 'undefined') {
        window.sessionStorage?.removeItem('breadcrumb-referrer');
      }
    } catch {
      /* private mode */
    }
    try {
      return await Product.loader({ params: { id: params.id }, locale: params.locale });
    } catch (error) {
      return redirectHomeIfNotFound(error, { locale: params.locale, preload });
    }
  },
  head: withThemeHead(Product, extendProductHead),
  pendingComponent: () => <ProductPendingPreview />,
  component: ProductComponent,
});

function ProductComponent() {
  const data: ProductPageProps = Route.useLoaderData();
  const breadcrumbs = (data.page?.breadcrumbs ?? []).map((b) => {
    const item = b as unknown as { name?: string; title?: string; url?: string | null };
    return {
      title: item.name || item.title || '',
      url: item.url ?? undefined,
    };
  });

  return (
    <ProductPageView
      key={data.product.id}
      product={data.product as unknown as SallaProduct}
      breadcrumbs={breadcrumbs}
    />
  );
}
