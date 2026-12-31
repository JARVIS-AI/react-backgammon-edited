'use client';

import { useLocale, useTranslations } from 'next-intl';
import {
	useCallback,
	useEffect,
	useRef,
	useState,
	type ReactNode,
} from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from '../data/store';
import { setTheme, type Theme } from '../data/uiSlice';
import { Link, usePathname, useRouter } from '../i18n/navigation';

const NEXT_THEME: Record<Theme, Theme> = {
	system: 'light',
	light: 'dark',
	dark: 'system',
};

const STORAGE_KEY = 'backgammon-theme';

const ThemeIcon = ({ theme }: { theme: Theme }) => (
	<svg
		aria-hidden="true"
		viewBox="0 0 24 24"
		className="size-5"
		fill="none"
		stroke="currentColor"
		strokeWidth="1.8"
	>
		{theme === 'dark' && (
			<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
		)}
		{theme === 'light' && (
			<>
				<circle cx="12" cy="12" r="4" />
				<path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
			</>
		)}
		{theme === 'system' && (
			<>
				<rect x="3" y="4" width="18" height="13" rx="2" />
				<path d="M8 21h8M12 17v4" />
			</>
		)}
	</svg>
);

/** Page frame: header with the brand and the theme toggle, then content. */
export const AppShell = ({ children }: { children: ReactNode }) => {
	const t = useTranslations('AppShell');
	const locale = useLocale();
	const router = useRouter();
	const pathname = usePathname();
	const dispatch = useDispatch<AppDispatch>();
	const theme = useSelector((root: RootState) => root.ui.theme);
	const variant = useSelector((root: RootState) => root.game.state.variant);
	const [aboutOpen, setAboutOpen] = useState(false);

	const [isClosing, setIsClosing] = useState(false);
	const closeTimeoutRef = useRef<number | null>(null);

	const isHome = pathname === '/' || pathname === '';
	const title = isHome ? t('variants.backgammon') : t(`variants.${variant}`);
	const nextLocale = locale === 'fa' ? 'en' : 'fa';

	const themeLabel: Record<Theme, string> = {
		system: t('theme.system'),
		light: t('theme.light'),
		dark: t('theme.dark'),
	};

	useEffect(() => {
		document.title = title;
	}, [title]);

	// Restore the remembered theme once.
	useEffect(() => {
		try {
			const saved = localStorage.getItem(STORAGE_KEY) as Theme | null;
			if (saved === 'light' || saved === 'dark')
				dispatch(setTheme(saved));
		} catch {
			// storage blocked: keep the system theme
		}
	}, [dispatch]);

	useEffect(() => {
		const root = document.documentElement;
		if (theme === 'system') root.removeAttribute('data-theme');
		else root.setAttribute('data-theme', theme);
		try {
			localStorage.setItem(STORAGE_KEY, theme);
		} catch {
			// storage blocked: the choice lasts for this visit only
		}
	}, [theme]);

	const closeAbout = useCallback(() => {
		if (isClosing || !aboutOpen) return;
		setIsClosing(true);
		closeTimeoutRef.current = window.setTimeout(() => {
			setAboutOpen(false);
			setIsClosing(false);
			closeTimeoutRef.current = null;
		}, 180);
	}, [aboutOpen, isClosing]);

	useEffect(() => {
		if (!aboutOpen) return;
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === 'Escape') closeAbout();
		};
		window.addEventListener('keydown', onKeyDown);
		return () => window.removeEventListener('keydown', onKeyDown);
	}, [aboutOpen, closeAbout]);

	const openAbout = () => {
		if (closeTimeoutRef.current) {
			window.clearTimeout(closeTimeoutRef.current);
			closeTimeoutRef.current = null;
		}
		setIsClosing(false);
		setAboutOpen(true);
	};

	useEffect(() => {
		return () => {
			if (closeTimeoutRef.current) {
				window.clearTimeout(closeTimeoutRef.current);
			}
		};
	}, []);

	return (
		// Phones held sideways: exactly one screen high, so the game never scrolls.
		<div className="flex min-h-dvh flex-col [@media(orientation:landscape)_and_(max-height:500px)]:h-dvh">
			<header className="mx-auto flex w-full max-w-[1200px] items-center justify-between px-4 py-3">
				<Link
					href="/"
					className="font-display text-xl font-semibold tracking-tight"
				>
					{title}
				</Link>
				<div className="flex items-center gap-1">
					{!isHome && (
						<Link
							href="/"
							className="inline-flex min-h-11 items-center rounded-control px-3 text-sm font-medium hover:bg-surface sm:min-h-9"
						>
							{t('newGame')}
						</Link>
					)}
					<button
						type="button"
						onClick={() => router.replace(pathname, { locale: nextLocale })}
						className="inline-flex min-h-11 items-center rounded-control px-2.5 text-sm font-medium text-muted hover:bg-surface hover:text-ink sm:min-h-9"
					>
						{t('switchLocale')}
					</button>
					<button
						type="button"
						aria-label={t('about.label')}
						onClick={openAbout}
						className="inline-flex min-h-11 items-center rounded-control px-2.5 text-sm font-medium text-muted hover:bg-surface hover:text-ink sm:min-h-9"
					>
						{t('about.button')}
					</button>
					<button
						type="button"
						aria-label={themeLabel[theme]}
						title={themeLabel[theme]}
						onClick={() => dispatch(setTheme(NEXT_THEME[theme]))}
						className="inline-flex size-11 items-center justify-center rounded-control text-muted hover:bg-surface hover:text-ink sm:size-9"
					>
						<ThemeIcon theme={theme} />
					</button>
				</div>
			</header>
			<main
				className={`mx-auto flex w-full max-w-[1200px] flex-1 flex-col px-4 [@media(orientation:landscape)_and_(max-height:500px)]:min-h-0 [@media(orientation:landscape)_and_(max-height:500px)]:overflow-y-auto ${
					isHome ? 'pb-10' : 'pb-3 md:pb-10'
				}`}
			>
				{children}
			</main>

			{aboutOpen && (
				<div
					role="dialog"
					aria-modal="true"
					aria-labelledby="about-creator-title"
					onClick={closeAbout}
					className={`fixed inset-0 z-50 flex items-center justify-center bg-canvas/60 p-4 backdrop-blur-md ${
						isClosing ? 'animate-dialog-backdrop-out' : 'animate-dialog-backdrop'
					}`}
				>
					<div
						onClick={(event) => event.stopPropagation()}
						className={`w-full max-w-md rounded-card border border-line bg-surface p-6 text-ink shadow-raised ${
							isClosing ? 'animate-dialog-panel-out' : 'animate-dialog-panel'
						}`}
					>
						<div className="flex items-start justify-between gap-4">
							<div>
								<h2
									id="about-creator-title"
									className="font-display text-lg font-semibold"
								>
									{t('about.title')}
								</h2>
								<p className="mt-1 text-sm text-muted">
									{t('about.subtitle')}
								</p>
							</div>
							<button
								type="button"
								aria-label={t('about.close')}
								onClick={closeAbout}
								className="inline-flex size-9 shrink-0 items-center justify-center rounded-control text-muted hover:bg-canvas hover:text-ink"
							>
								<span aria-hidden="true">✕</span>
							</button>
						</div>

						<p className="mt-4 text-sm leading-relaxed text-ink/90">
							{t('about.description')}
						</p>

						<div className="mt-6 flex justify-end">
							<button
								type="button"
								onClick={closeAbout}
								className="inline-flex min-h-9 items-center justify-center rounded-control border border-control bg-canvas px-4 text-sm font-medium text-ink hover:bg-surface"
							>
								{t('about.close')}
							</button>
						</div>
					</div>
				</div>
			)}
		</div>
	);
};
