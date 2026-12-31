'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';
import { useDispatch, useSelector, useStore } from 'react-redux';
import { newGame } from '../data/gameSlice';
import { configureSession, isMatchOver, nextGame } from '../data/sessionSlice';
import {
	onlineHolderOf,
	type AppDispatch,
	type AppStore,
	type RootState,
} from '../data/store';
import { opponent } from '../engine/constants';
import { useRouter } from '../i18n/navigation';
import { PlayerType } from '../types/PlayerType';
import { Button } from './primitives/Button';
import { Dialog } from './primitives/Dialog';

/**
 * Online, the server starts the next game (or a new match) for both
 * players; whoever clicks first starts it, the other tab follows.
 */
const OnlineNext = ( { matchOver }: { matchOver: boolean } ) => {
	const t = useTranslations( 'Game.over' );
	const store = useStore() as AppStore;
	const roomId = useSelector(
		( root: RootState ) => root.net?.roomId ?? null
	);
	const gameNumber = useSelector(
		( root: RootState ) => root.session.gameNumber
	);
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState< string | null >( null );
	const start = async () => {
		const holder = onlineHolderOf( store );
		if ( ! holder.current || ! roomId ) return;
		setBusy( true );
		setError( null );
		try {
			await holder.current.transport.rematch( roomId, gameNumber );
			holder.refresh?.();
		} catch {
			setError( t( 'startFailed' ) );
			setBusy( false );
		}
	};
	return (
		<>
			<Button
				variant="primary"
				className="flex-1"
				disabled={ busy }
				onClick={ start }
			>
				{ busy
					? t( 'starting' )
					: matchOver
						? t( 'newMatch' )
						: t( 'nextGame' ) }
			</Button>
			{ error && (
				<p role="alert" className="w-full text-sm text-danger">
					{ error }
				</p>
			) }
		</>
	);
};

/** Result, points and match score, with the way forward. */
export const GameOverDialog = () => {
	const t = useTranslations( 'Game.over' );
	const format = useFormatter();
	const dispatch = useDispatch< AppDispatch >();
	const router = useRouter();
	const game = useSelector( ( root: RootState ) => root.game.state );
	const session = useSelector( ( root: RootState ) => root.session );
	// Online, the server starts the next game (rematch), never this tab alone.
	const online = useSelector( ( root: RootState ) => root.net !== null );
	if ( game.phase !== 'over' || ! game.result ) return null;

	const names = {
		[ PlayerType.PLAYER_ONE ]:
			session.players[ PlayerType.PLAYER_ONE ].name,
		[ PlayerType.PLAYER_TWO ]:
			session.players[ PlayerType.PLAYER_TWO ].name,
	};
	const result = game.result;
	const matchOver = isMatchOver( session.scores, session.matchTarget );
	const winner = result.winner ? names[ result.winner ] : '';
	const loser = result.winner ? names[ opponent( result.winner ) ] : '';
	const title =
		result.winner === null
			? t( 'draw' )
			: t( matchOver ? 'winsMatch' : 'winsGame', { winner } );
	const restart = { variant: game.variant, options: game.options };

	return (
		// A decision is required: Escape does not dismiss this dialog.
		<Dialog open title={ title } onClose={ () => {} }>
			<p className="text-sm text-muted">
				{ t( `results.${ result.kind }`, { winner, loser } ) }
			</p>
			{ result.winner !== null && (
				<p className="mt-1 text-sm">
					{ t( 'points', { points: result.points } ) }
				</p>
			) }
			<div className="my-5 flex items-center justify-between rounded-control bg-canvas px-4 py-3 tabular-nums">
				<span className="truncate">
					{ names[ PlayerType.PLAYER_ONE ] }
				</span>
				<span className="px-3 text-xl font-semibold">
					{ format.number( session.scores[ PlayerType.PLAYER_ONE ] ) }{ ' ' }
					–{ ' ' }
					{ format.number( session.scores[ PlayerType.PLAYER_TWO ] ) }
				</span>
				<span className="truncate text-end">
					{ names[ PlayerType.PLAYER_TWO ] }
				</span>
			</div>
			<p className="mb-4 text-xs text-muted">
				{ t( 'matchTo', { target: session.matchTarget } ) }
			</p>
			<div className="flex flex-wrap gap-2">
				{ online && <OnlineNext matchOver={ matchOver } /> }
				{ ! online && ! matchOver && (
					<Button
						variant="primary"
						className="flex-1"
						onClick={ () => {
							dispatch( nextGame() );
							dispatch( newGame( restart ) );
						} }
					>
						{ t( 'nextGame' ) }
					</Button>
				) }
				{ ! online && (
					<Button
						variant={ matchOver ? 'primary' : 'secondary' }
						className="flex-1"
						onClick={ () => {
							dispatch(
								configureSession( {
									players: session.players,
									matchTarget: session.matchTarget,
								} )
							);
							dispatch( newGame( restart ) );
						} }
					>
						{ t( 'newMatch' ) }
					</Button>
				) }
				<Button variant="ghost" onClick={ () => router.push( '/' ) }>
					{ t( 'startScreen' ) }
				</Button>
			</div>
		</Dialog>
	);
};
