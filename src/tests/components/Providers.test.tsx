import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { useStore } from 'react-redux';
import { Providers } from '../../app/providers';
import { newGame } from '../../data/gameSlice';
import type { AppStore } from '../../data/store';

const mountApp = () => {
	let store: AppStore | null = null;
	const Probe = () => {
		store = useStore() as AppStore;
		return null;
	};
	const view = render(
		<Providers>
			<Probe />
		</Providers>
	);
	return { store: store as unknown as AppStore, unmount: view.unmount };
};

describe( 'Providers', () => {
	// Switching the language changes the [locale] segment, which remounts
	// the root layout and Providers with it.
	it( 'keeps the game in play when the layout remounts', () => {
		const first = mountApp();
		first.store.dispatch( newGame( { variant: 'triktrak' } ) );
		const playing = first.store.getState().game.state;
		first.unmount();

		const second = mountApp();
		expect( second.store ).toBe( first.store );
		expect( second.store.getState().game.state.variant ).toBe( 'triktrak' );
		expect( second.store.getState().game.state.checkers ).toEqual(
			playing.checkers
		);
	} );
} );
