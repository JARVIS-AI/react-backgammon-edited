// src/app/[locale]/layout.tsx
import type { Metadata } from 'next';
import { Fraunces, Inter, Vazirmatn } from 'next/font/google';
import localFont from 'next/font/local';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';
import { AppShell } from '../../components/AppShell';
import { InlineScript } from '../../components/InlineScript';
import { Providers } from '../providers';
import { isRtl, locales, type Locale } from '../../i18n/config';
import '../../styles/globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  weight: ['600'],
});

const vazir = Vazirmatn({
	subsets: ['arabic'],
	variable: '--font-vazir',
	weight: ['400', '500', '600', '700'],
	display: 'swap',
});

const bon = localFont({
	src: [
		{ path: '../../assets/fonts/Bon/bon-Thin.woff2', weight: '100', style: 'normal' },
		{ path: '../../assets/fonts/Bon/bon-Extralight.woff2', weight: '200', style: 'normal' },
		{ path: '../../assets/fonts/Bon/bon-Light.woff2', weight: '300', style: 'normal' },
		{ path: '../../assets/fonts/Bon/bon-Regular.woff2', weight: '400', style: 'normal' },
		{ path: '../../assets/fonts/Bon/bon-Medium.woff2', weight: '500', style: 'normal' },
		{ path: '../../assets/fonts/Bon/bon-SemiBold.woff2', weight: '600', style: 'normal' },
		{ path: '../../assets/fonts/Bon/bon-Bold.woff2', weight: '700', style: 'normal' },
		{ path: '../../assets/fonts/Bon/bon-Extrabold.woff2', weight: '800', style: 'normal' },
		{ path: '../../assets/fonts/Bon/bon-Black.woff2', weight: '900', style: 'normal' },
	],
	variable: '--font-bon',
	display: 'swap',
});

const azarMehr = localFont({
	src: [
		{ path: '../../assets/fonts/AzarMehr/100-AzarMehr-Thin.ttf', weight: '100', style: 'normal' },
		{ path: '../../assets/fonts/AzarMehr/200-AzarMehr-Extra-Light.ttf', weight: '200', style: 'normal' },
		{ path: '../../assets/fonts/AzarMehr/300-AzarMehr-Light.ttf', weight: '300', style: 'normal' },
		{ path: '../../assets/fonts/AzarMehr/400-AzarMehr-Regular.ttf', weight: '400', style: 'normal' },
		{ path: '../../assets/fonts/AzarMehr/500-AzarMehr-Medium.ttf', weight: '500', style: 'normal' },
		{ path: '../../assets/fonts/AzarMehr/600-AzarMehr-Semi-Bold.ttf', weight: '600', style: 'normal' },
		{ path: '../../assets/fonts/AzarMehr/700-AzarMehr-Bold.ttf', weight: '700', style: 'normal' },
		{ path: '../../assets/fonts/AzarMehr/800-AzarMehr-Extra-Bold.ttf', weight: '800', style: 'normal' },
		{ path: '../../assets/fonts/AzarMehr/900-AzarMehr-Black.ttf', weight: '900', style: 'normal' },
	],
	variable: '--font-azarMehr',
	display: 'swap',
});

export const metadata: Metadata = {
  title: 'Backgammon',
  description:
    'Backgammon and Dutch Triktrak, locally, against the AI or online.',
};

/**
 * Runs before the first paint so a saved light or dark choice applies
 * without a flash. AppShell keeps it in sync afterwards. Not next/script,
 * which waits for the app bundles.
 */
const THEME_SCRIPT = `try{var t=localStorage.getItem('backgammon-theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t)}catch(e){}`;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!locales.includes(locale as Locale)) notFound();
  setRequestLocale(locale as Locale);

  const messages = await getMessages();
  const dir = isRtl(locale as Locale) ? 'rtl' : 'ltr';

  return (
    <html
      lang={locale}
      dir={dir}
      className={`${inter.variable} ${fraunces.variable} ${azarMehr.variable} ${bon.variable} ${vazir.variable}`}
      suppressHydrationWarning
    >
      <head>
        <InlineScript html={THEME_SCRIPT} />
      </head>
      <body>
        <Providers>
          <NextIntlClientProvider messages={messages}>
            <AppShell>{children}</AppShell>
          </NextIntlClientProvider>
        </Providers>
      </body>
    </html>
  );
}
