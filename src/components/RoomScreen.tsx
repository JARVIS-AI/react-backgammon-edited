'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useStore } from 'react-redux';
import type { AppStore } from '../data/createStore';
import { Link } from '../i18n/navigation';
import { appRoomDeps } from '../net/appRoom';
import { onlineConfigured } from '../net/config';
import { useRoom, type RoomDeps } from '../net/useRoom';
import { Game } from './Game';
import { JoinRoom } from './JoinRoom';
import { RoomLobby } from './RoomLobby';
import { Button } from './primitives/Button';

const Message = ( {
	title,
	children,
	onRetry,
}: {
	title: string;
	children: React.ReactNode;
	onRetry?: () => void;
} ) => {
	const t = useTranslations( 'Room' );
	return (
		<section className="mx-auto w-full max-w-md rounded-card border border-line bg-surface p-6 shadow-raised">
			<h1 className="mb-2 font-display text-2xl font-semibold">
				{ title }
			</h1>
			<div className="text-sm text-muted">{ children }</div>
			{ onRetry && (
				<Button
					variant="primary"
					className="me-2 mt-4 min-h-11 sm:min-h-10"
					onClick={ onRetry }
				>
					{ t( 'retry' ) }
				</Button>
			) }
			<Link
				href="/"
				className="mt-4 inline-flex min-h-11 items-center rounded-control bg-accent px-4 font-medium text-accent-ink sm:min-h-10"
			>
				{ t( 'backToStart' ) }
			</Link>
		</section>
	);
};

const Unavailable = () => {
	const t = useTranslations( 'Room.unavailable' );
	return <Message title={ t( 'title' ) }>{ t( 'body' ) }</Message>;
};

/** /room/CODE: the lobby, the invitation, or the online game itself. */
export const RoomScreen = ( props: { code: string; deps?: RoomDeps } ) =>
	// A build without Supabase keys explains itself instead of failing.
	props.deps || onlineConfigured() ? (
		<ConnectedRoom { ...props } />
	) : (
		<Unavailable />
	);

const ConnectedRoom = ( { code, deps }: { code: string; deps?: RoomDeps } ) => {
	const t = useTranslations( 'Room' );
	const store = useStore() as AppStore;
	// The app's real backend, created once; tests pass their own.
	const [ resolved ] = useState< RoomDeps >(
		() => deps ?? appRoomDeps( store )
	);
	const { state, join, retry } = useRoom( code, resolved );
	const shown = code.toUpperCase();

	switch ( state.kind ) {
		case 'loading':
			return (
				<p role="status" className="mx-auto text-sm text-muted">
					{ t( 'opening', { code: shown } ) }
				</p>
			);
		case 'not-found':
			return (
				<Message title={ t( 'notFound.title' ) }>
					{ t( 'notFound.body', { code: shown } ) }
				</Message>
			);
		case 'full':
			return (
				<Message title={ t( 'full.title' ) }>
					{ t( 'full.body', { code: shown } ) }
				</Message>
			);
		case 'error':
			return (
				<Message title={ t( 'error.title' ) } onRetry={ retry }>
					{ t( 'error.body', { code: state.code } ) }
				</Message>
			);
		case 'lobby':
			return <RoomLobby room={ state.room } />;
		case 'join':
			return <JoinRoom room={ state.room } onJoin={ join } />;
		case 'playing':
			return <Game />;
	}
};
