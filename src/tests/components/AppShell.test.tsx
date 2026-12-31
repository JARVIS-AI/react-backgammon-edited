import type { ReactNode } from 'react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import messages from '../../../messages/en.json';
import { AppShell } from '../../components/AppShell';
import { makeStore } from '../../data/createStore';
import { newGame } from '../../data/gameSlice';

let pathname = '/';
vi.mock('../../i18n/navigation', () => ({
	Link: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
		<a href={href} {...rest}>
			{children}
		</a>
	),
	redirect: vi.fn(),
	usePathname: () => pathname,
	useRouter: () => ({
		push: vi.fn(),
		replace: vi.fn(),
		prefetch: vi.fn(),
		back: vi.fn(),
		forward: vi.fn(),
		refresh: vi.fn(),
	}),
	getPathname: vi.fn(() => pathname),
}));

const renderShell = (store = makeStore()) => {
	render(
		<NextIntlClientProvider locale="en" messages={messages}>
			<Provider store={store}>
				<AppShell>
					<p>content</p>
				</AppShell>
			</Provider>
		</NextIntlClientProvider>
	);
	return store;
};

describe('AppShell', () => {
	beforeEach(() => {
		pathname = '/';
		document.documentElement.removeAttribute('data-theme');
		try {
			localStorage.clear();
		} catch {
			// storage unavailable in this environment
		}
	});

	it('offers a new game in the header during a game, not on the start screen', () => {
		pathname = '/game';
		renderShell();
		expect(
			screen.getByRole('link', { name: 'New game' })
		).toHaveAttribute('href', '/');
	});

	it('has no new-game link on the start screen', () => {
		pathname = '/';
		renderShell();
		expect(
			screen.queryByRole('link', { name: 'New game' })
		).not.toBeInTheDocument();
	});

	it('renders a header with a home link and the page content', () => {
		renderShell();
		expect(screen.getByRole('banner')).toBeInTheDocument();
		expect(
			screen.getByRole('link', { name: /backgammon/i })
		).toHaveAttribute('href', '/');
		expect(screen.getByRole('main')).toHaveTextContent('content');
	});

	it('names the game being played in the header and the tab title', () => {
		pathname = '/game';
		const store = makeStore();
		store.dispatch(newGame({ variant: 'triktrak' }));
		renderShell(store);
		expect(
			screen.getByRole('link', { name: 'Triktrak' })
		).toHaveAttribute('href', '/');
		expect(document.title).toBe('Triktrak');
	});

	it('shows Backgammon on the start screen whatever was played last', () => {
		pathname = '/';
		const store = makeStore();
		store.dispatch(newGame({ variant: 'triktrak' }));
		renderShell(store);
		expect(
			screen.getByRole('link', { name: 'Backgammon' })
		).toBeInTheDocument();
		expect(document.title).toBe('Backgammon');
	});

	it('cycles the theme system → light → dark → system and sets data-theme', async () => {
		const store = renderShell();
		const toggle = screen.getByRole('button', { name: /theme/i });
		expect(document.documentElement).not.toHaveAttribute('data-theme');
		await userEvent.click(toggle);
		expect(store.getState().ui.theme).toBe('light');
		expect(document.documentElement).toHaveAttribute(
			'data-theme',
			'light'
		);
		await userEvent.click(toggle);
		expect(document.documentElement).toHaveAttribute(
			'data-theme',
			'dark'
		);
		await userEvent.click(toggle);
		expect(store.getState().ui.theme).toBe('system');
		expect(document.documentElement).not.toHaveAttribute('data-theme');
	});
});
