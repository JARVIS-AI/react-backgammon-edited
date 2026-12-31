'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Provider } from 'react-redux';
import { makeAppStore, type AppStore } from '../data/store';

let tabStore: AppStore | null = null;

/**
 * One store per browser tab, created lazily so nothing game-related runs
 * at module scope. It outlives this component: switching the language
 * remounts the root layout, and the game must go on. The server gets a new
 * store per request, so visitors never share one.
 */
const storeForTab = (): AppStore => {
	if ( typeof window === 'undefined' ) return makeAppStore();
	tabStore ??= makeAppStore();
	return tabStore;
};

export function Providers( { children }: { children: ReactNode } ) {
	const [ store ] = useState< AppStore >( storeForTab );

	// Dev-only hook so tools (tests, the bot) can read and drive the game
	// through the same reducers the UI uses.
	useEffect( () => {
		if ( process.env.NODE_ENV === 'development' ) {
			( window as unknown as { __backgammonStore: AppStore } ).__backgammonStore =
				store;
		}
	}, [ store ] );

	return <Provider store={ store }>{ children }</Provider>;
}
