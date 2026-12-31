import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

const routerMock = {
	push: vi.fn(),
	replace: vi.fn(),
	prefetch: vi.fn(),
	back: vi.fn(),
	forward: vi.fn(),
	refresh: vi.fn(),
};

vi.mock('../i18n/navigation', () => ({
	Link: 'a',
	redirect: vi.fn(),
	usePathname: () => '/',
	useRouter: () => routerMock,
	getPathname: vi.fn(() => '/'),
}));

afterEach(() => cleanup());
