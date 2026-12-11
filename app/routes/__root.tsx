import { lazy, Suspense, type CSSProperties } from 'react';
import { Scripts, Outlet } from '@tanstack/react-router';
import { TwilightProvider } from '@salla.sa/twilight-theme-engine';
import {
  createTwilightRootRoute,
  getTwilightContext,
  ThemeHeadContent,
  ThemeStylesheet,
} from '@salla.sa/twilight-theme-engine/tanstack';
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools';
import themeTranslations from 'virtual:twilight/theme-translations';
import devSchema from 'virtual:twilight/schema';
import { ThemeLayout } from '../components/layout/ThemeLayout';
import { withStoreOrganizationName, type AdaptedHeadResult } from '../lib/seoHead';
import appCssUrl from '../styles/app.css?url';

const DevSettingsWidget = import.meta.env.DEV
  ? lazy(() =>
      import('@salla.sa/twilight-theme-engine/dev').then((m) => ({
        default: m.DevSettingsWidget,
      })),
    )
  : null;

type RootHeadFn = (ctx: never) => AdaptedHeadResult;

const createRoot = createTwilightRootRoute();
const engineHead = (createRoot({}) as unknown as { options: { head?: RootHeadFn } }).options.head;

function storeNameForOrganization(): string | undefined {
  try {
    const name = getTwilightContext().settings?.store?.name;
    return typeof name === 'string' && name.trim() ? name.trim() : undefined;
  } catch {
    return undefined;
  }
}

export const Route = createRoot({
  shellComponent: RootComponent,
  ...(typeof engineHead === 'function'
    ? {
        head: (ctx: never) =>
          withStoreOrganizationName(engineHead(ctx), storeNameForOrganization()),
      }
    : {}),
});

function devSettingOverrides(): Record<string, unknown> | undefined {
  if (!import.meta.env.DEV) return undefined;
  const state = (
    globalThis as {
      __twilightDevPreview__?: { enabled?: boolean; settings?: Record<string, unknown> };
    }
  ).__twilightDevPreview__;
  return state?.enabled ? state.settings : undefined;
}

function readThemeSettings(
  ctx: ReturnType<typeof getTwilightContext>,
): Record<string, unknown> | undefined {
  let settings: Record<string, unknown> | undefined;
  try {
    settings = ctx.settings.theme?.settings as Record<string, unknown> | undefined;
  } catch {
    settings = undefined;
  }
  const dev = devSettingOverrides();
  return dev ? { ...settings, ...dev } : settings;
}

function resolvePreset(raw: unknown): 'modern' | 'luxury' | 'dark' {
  const first = Array.isArray(raw) ? raw[0] : raw;
  const val = typeof first === 'string' ? first : (first as { value?: string } | undefined)?.value;
  if (val === 'luxury' || val === 'dark') return val;
  return 'modern';
}

function RootComponent() {
  const ctx = getTwilightContext();
  const settings = readThemeSettings(ctx);
  const preset = resolvePreset(settings?.theme_preset);
  const forceDark = settings?.force_dark_mode === true;
  const effectivePreset = forceDark ? 'dark' : preset;

  const cardRadiusRaw = Number(settings?.card_radius ?? 14);
  const buttonRadiusRaw = Number(settings?.button_radius ?? 10);
  const cardRadius = Number.isFinite(cardRadiusRaw)
    ? Math.max(0, Math.min(28, cardRadiusRaw))
    : 14;
  const buttonRadius = Number.isFinite(buttonRadiusRaw)
    ? Math.max(0, Math.min(30, buttonRadiusRaw))
    : 10;

  const rootStyle = {
    '--th-radius-card': `${cardRadius}px`,
    '--th-radius-btn': `${buttonRadius}px`,
  } as CSSProperties;

  return (
    <html
      lang={ctx.locale}
      dir={ctx.dir}
      data-th-preset={effectivePreset}
      data-color-scheme={effectivePreset === 'dark' ? 'dark' : 'light'}
      style={rootStyle}
      suppressHydrationWarning
    >
      <head>
        <meta charSet="UTF-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <ThemeStylesheet href={appCssUrl} />
        <ThemeHeadContent />
      </head>
      <body suppressHydrationWarning>
        <noscript>
          To get full functionality of this site you need to enable JavaScript.
        </noscript>
        <TwilightProvider
          translations={themeTranslations}
          layout={ThemeLayout}
          toastMobilePosition="top-center"
        >
          <Outlet />
        </TwilightProvider>
        <TanStackRouterDevtools position="bottom-right" />
        {DevSettingsWidget && (
          <Suspense fallback={null}>
            <DevSettingsWidget schema={devSchema} />
          </Suspense>
        )}
        <Scripts />
      </body>
    </html>
  );
}
