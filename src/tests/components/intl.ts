/**
 * Testing Library with the app's translations around everything rendered,
 * as in the root layout. English unless a test asks for another locale.
 */
import { createElement, type ReactElement, type ReactNode } from 'react';
import { NextIntlClientProvider } from 'next-intl';
import { render as baseRender } from '@testing-library/react';
import en from '../../../messages/en.json';
import fa from '../../../messages/fa.json';
import type { Locale } from '../../i18n/config';

const MESSAGES = { en, fa };

export * from '@testing-library/react';

export const render = ( ui: ReactElement, locale: Locale = 'en' ) =>
	baseRender( ui, {
		wrapper: ( { children }: { children: ReactNode } ) =>
			createElement( NextIntlClientProvider, {
				locale,
				messages: MESSAGES[ locale ],
				children,
			} ),
	} );
