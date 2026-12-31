'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { offerDouble, resign, undoStep } from '../data/gameSlice';
import { requestRoll } from '../data/intents';
import { selectAwaitsHumanRoll, selectCanDouble } from '../data/selectors';
import type { AppDispatch, RootState } from '../data/store';
import { opponent } from '../engine/constants';
import { getEngine } from '../engine';
import { Button } from './primitives/Button';
import { Dialog } from './primitives/Dialog';
import { selectCubeAllowed } from '../data/selectors';

/** The actions of the player to move: roll, double, undo, resign. */
export const ActionBar = ( { extra }: { extra?: React.ReactNode } ) => {
	const t = useTranslations( 'Game' );
	const dispatch = useDispatch< AppDispatch >();
	const game = useSelector( ( root: RootState ) => root.game.state );
	const players = useSelector( ( root: RootState ) => root.session.players );
	const awaitsRoll = useSelector( selectAwaitsHumanRoll );
	const canDouble = useSelector( selectCanDouble );
	const cubeAllowed = useSelector( selectCubeAllowed );
	const [ confirmResign, setConfirmResign ] = useState( false );
	const cubeInGame =
		game.options.cube && getEngine( game.variant ).supportsCube;

	const humans = (
		Object.keys( players ) as Array< keyof typeof players >
	 ).filter( ( p ) => players[ p ].kind === 'human' );
	const humanToAct =
		game.player !== null && players[ game.player ].kind === 'human';
	// With one human at the table, Resign always means that human.
	const resigner = humans.length === 1 ? humans[ 0 ] : game.player;
	const inPlay =
		resigner !== null &&
		( game.phase === 'moving' || game.phase === 'awaiting-roll' );
	const canUndo =
		humanToAct && game.phase === 'moving' && game.turnSteps.length > 0;
	const winner = resigner ? players[ opponent( resigner ) ].name : '';

	return (
		<div className="flex flex-col gap-2">
			{ awaitsRoll && (
				<div className="flex gap-2">
					<Button
						variant="primary"
						className="min-h-11 flex-1 text-base"
						onClick={ () => dispatch( requestRoll() ) }
					>
						{ t( 'actions.roll' ) }
					</Button>
					<Button
						className="min-h-11 flex-1 text-base"
						disabled={ ! canDouble }
						onClick={ () =>
							game.player &&
							dispatch( offerDouble( { player: game.player } ) )
						}
					>
						{ t( 'actions.double' ) }
					</Button>
				</div>
			) }
			<div
				role="group"
				aria-label={ t( 'actions.label' ) }
				className="flex flex-wrap items-center gap-2"
			>
				<Button
					className="min-h-11 sm:min-h-9"
					onClick={ () => dispatch( undoStep() ) }
					disabled={ ! canUndo }
				>
					{ t( 'actions.undo' ) }
				</Button>
				<Button
					className="min-h-11 sm:min-h-9"
					onClick={ () => setConfirmResign( true ) }
					disabled={ ! inPlay }
				>
					{ t( 'actions.resign' ) }
				</Button>
				{ extra && <span className="ms-auto">{ extra }</span> }
			</div>
			{ cubeInGame &&
				game.cube.owner === null &&
				game.phase !== 'idle' && (
					<p className="text-xs text-muted">
						{ t( 'cubeInMiddle', { value: game.cube.value } ) }
						{ ! cubeAllowed && ` · ${ t( 'crawford' ) }` }
					</p>
				) }
			<Dialog
				open={ confirmResign && inPlay }
				title={ t( 'resignDialog.title' ) }
				onClose={ () => setConfirmResign( false ) }
			>
				<p className="mb-5 text-sm text-muted">
					{ t( 'resignDialog.body', {
						winner,
						points: game.cube.value,
					} ) }
				</p>
				<div className="flex gap-2">
					<Button
						className="flex-1"
						onClick={ () => setConfirmResign( false ) }
					>
						{ t( 'resignDialog.keepPlaying' ) }
					</Button>
					<Button
						variant="primary"
						className="flex-1"
						onClick={ () => {
							setConfirmResign( false );
							if ( resigner )
								dispatch( resign( { player: resigner } ) );
						} }
					>
						{ t( 'resignDialog.confirm' ) }
					</Button>
				</div>
			</Dialog>
		</div>
	);
};
