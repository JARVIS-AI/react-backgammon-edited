'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { RoomView } from '../server/rooms';
import { Button } from './primitives/Button';

/** Translation key per refusal of the server. */
const REFUSALS: Record< string, string > = {
	ROOM_FULL: 'errors.full',
	ROOM_NOT_FOUND: 'errors.notFound',
};

/** A friend's invitation: enter a name and take the free seat. */
export const JoinRoom = ( {
	room,
	onJoin,
}: {
	room: RoomView;
	onJoin: ( name: string ) => Promise< void >;
} ) => {
	const t = useTranslations( 'Room.join' );
	const games = useTranslations( 'AppShell.variants' );
	const defaultName = useTranslations( 'StartScreen' )( 'defaultDarkName' );
	const [ name, setName ] = useState( defaultName );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState< string | null >( null );

	const submit = async ( event: React.FormEvent ) => {
		event.preventDefault();
		setBusy( true );
		setError( null );
		try {
			await onJoin( name.trim() || defaultName );
		} catch ( e ) {
			setError(
				t(
					REFUSALS[ ( e as { code?: string } ).code ?? '' ] ??
						'errors.failed'
				)
			);
			setBusy( false );
		}
	};

	return (
		<form
			onSubmit={ submit }
			className="mx-auto w-full max-w-md rounded-card border border-line bg-surface p-6 shadow-raised"
		>
			<h1 className="mb-1 font-display text-2xl font-semibold">
				{ t( 'title', {
					host: room.hostName,
					game: games( room.variant ),
				} ) }
			</h1>
			<p className="mb-5 text-sm text-muted">
				{ t( 'body', {
					points: room.matchTarget,
					host: room.hostName,
				} ) }
			</p>
			<label
				htmlFor="join-name"
				className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-muted"
			>
				{ t( 'nameLabel' ) }
			</label>
			<input
				id="join-name"
				value={ name }
				maxLength={ 24 }
				onChange={ ( e ) => setName( e.target.value ) }
				className="mb-4 block min-h-11 w-full rounded-control border border-control bg-surface px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-focus"
			/>
			{ error && (
				<p role="alert" className="mb-3 text-sm text-danger">
					{ error }
				</p>
			) }
			<Button
				type="submit"
				variant="primary"
				className="min-h-11 w-full"
				disabled={ busy }
			>
				{ busy ? t( 'joining' ) : t( 'submit' ) }
			</Button>
		</form>
	);
};
