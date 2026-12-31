'use client';

import { clsx } from 'clsx';
import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';
import { useDispatch } from 'react-redux';
import { newGame } from '../data/gameSlice';
import { configureSession } from '../data/sessionSlice';
import type { AppDispatch } from '../data/store';
import type { VariantId } from '../engine/types';
import { useRouter } from '../i18n/navigation';
import { appTransport, signIn } from '../net/appRoom';
import { onlineConfigured } from '../net/config';
import { PlayerType } from '../types';
import { Button } from './primitives/Button';
import { Segmented } from './primitives/Segmented';
import { Switch } from './primitives/Switch';

type Opponent = 'local' | 'ai' | 'online';
type Length = '1' | '3' | '5' | '7';
type Difficulty = 'easy' | 'medium' | 'hard';
type Rerolls = 'unlimited' | '1' | '2';
type PerPoint = 'none' | '5' | '3';

const VARIANT_IDS: Array<{ id: VariantId; available: boolean }> = [
	{ id: 'backgammon', available: true },
	{ id: 'triktrak', available: true },
];

/** Two stacked checkers as a tiny emblem for a variant card. */
const Emblem = ( { muted }: { muted: boolean } ) => (
	<svg
		aria-hidden="true"
		viewBox="0 0 40 40"
		className={ clsx( 'size-10 shrink-0', muted && 'grayscale' ) }
	>
		<circle
			cx="15"
			cy="24"
			r="11"
			className="fill-checker-dark stroke-checker-dark-rim"
			strokeWidth="1.5"
		/>
		<circle
			cx="25"
			cy="16"
			r="11"
			className="fill-checker-light stroke-checker-light-rim"
			strokeWidth="1.5"
		/>
	</svg>
);

const NameField = ( {
	label,
	value,
	onChange,
	swatch,
}: {
	label: string;
	value: string;
	onChange: ( value: string ) => void;
	swatch: string;
} ) => {
	const id = useId();
	return (
		<div className="flex flex-col gap-1.5">
			<label
				htmlFor={ id }
				className="text-xs font-medium uppercase tracking-wide text-muted"
			>
				{ label }
			</label>
			<div className="flex items-center gap-2 rounded-control border border-control bg-surface px-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus">
				<span
					aria-hidden="true"
					className={ clsx( 'size-3.5 rounded-full border', swatch ) }
				/>
				<input
					id={ id }
					value={ value }
					maxLength={ 24 }
					autoComplete="off"
					onChange={ ( e ) => onChange( e.target.value ) }
					className="min-h-10 w-full bg-transparent text-base outline-none"
				/>
			</div>
		</div>
	);
};

export const StartScreen = () => {
	const t = useTranslations( 'StartScreen' );
	const dispatch = useDispatch< AppDispatch >();
	const router = useRouter();
	const [ variant, setVariant ] = useState< VariantId >( 'triktrak' );
	const [ opponent, setOpponent ] = useState< Opponent >( 'ai' );
	const [ difficulty, setDifficulty ] = useState< Difficulty >( 'easy' );
	const [ blue, setBlue ] = useState( 'Niels' );
	const [ red, setRed ] = useState( t( 'defaultDarkName' ) );
	const [ length, setLength ] = useState< Length >( '1' );
	const [ cube, setCube ] = useState( true );
	const [ rerolls, setRerolls ] = useState< Rerolls >( 'unlimited' );
	const [ onlyIfCompleted, setOnlyIfCompleted ] = useState( true );
	const [ enterOnDoubles, setEnterOnDoubles ] = useState( false );
	const [ perPoint, setPerPoint ] = useState< PerPoint >( '5' );
	const [ finalTurn, setFinalTurn ] = useState( true );
	const variantLabel = useId();
	const online = onlineConfigured();

	const [ creating, setCreating ] = useState( false );
	const [ createError, setCreateError ] = useState< string | null >( null );
	const [ joinCode, setJoinCode ] = useState( '' );

	const gameOptions = () =>
		variant === 'triktrak'
			? {
					cube: false,
					rerollLimit:
						rerolls === 'unlimited' ? null : Number( rerolls ),
					rerollOnlyIfCompleted: onlyIfCompleted,
					enterOnlyOnDoubles: enterOnDoubles,
					maxCheckersPerPoint:
						perPoint === 'none' ? null : Number( perPoint ),
					finalTurnForSecondPlayer: finalTurn,
				}
			: // A double cannot change a 1-point match, so it plays without the cube.
				{ cube: cube && length !== '1' };

	/** Online: the server keeps the game; the friend joins with the link. */
	const createOnlineRoom = async () => {
		setCreating( true );
		setCreateError( null );
		try {
			await signIn();
			const { code } = await appTransport().createRoom( {
				variant,
				options: gameOptions(),
				matchTarget: Number( length ),
				name: blue.trim() || t( 'defaultLightName' ),
			} );
			router.push( `/room/${ code }` );
		} catch {
			setCreateError( t( 'errors.createRoomFailed' ) );
			setCreating( false );
		}
	};

	const start = () => {
		if ( opponent === 'online' ) {
			void createOnlineRoom();
			return;
		}
		dispatch(
			configureSession( {
				players: {
					[ PlayerType.PLAYER_ONE ]: {
						kind: 'human',
						name: blue.trim() || t( 'defaultLightName' ),
					},
					[ PlayerType.PLAYER_TWO ]:
						opponent === 'ai'
							? {
									kind: 'ai',
									name: t( 'computerName', {
										difficulty: t(
											`difficulties.${ difficulty }`
										),
									} ),
									level: difficulty,
								}
							: {
									kind: 'human',
									name: red.trim() || t( 'defaultDarkName' ),
								},
				},
				matchTarget: Number( length ),
			} )
		);
		dispatch( newGame( { variant, options: gameOptions() } ) );
		router.push( '/game' );
	};

	const join = ( event: React.FormEvent ) => {
		event.preventDefault();
		const code = joinCode.trim().toUpperCase();
		if ( code ) router.push( `/room/${ code }` );
	};

	return (
		<section className="mx-auto flex max-w-2xl flex-col gap-8 pt-4 sm:pt-10">
			<div>
				<h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">
					{ t( 'title' ) }
				</h1>
				<p className="mt-2 max-w-prose text-muted">
					{ t( 'subtitle' ) }
				</p>
			</div>

			<div className="flex flex-col gap-2">
				<span
					id={ variantLabel }
					className="text-xs font-medium uppercase tracking-wide text-muted"
				>
					{ t( 'gameLabel' ) }
				</span>
				<div
					role="radiogroup"
					aria-labelledby={ variantLabel }
					className="grid gap-3 sm:grid-cols-2"
				>
					{ VARIANT_IDS.map( ( v ) => {
						const checked = v.id === variant;
						return (
							<button
								key={ v.id }
								type="button"
								role="radio"
								aria-checked={ checked }
								tabIndex={ checked ? 0 : -1 }
								disabled={ ! v.available }
								onClick={ () => setVariant( v.id ) }
								className={ clsx(
									'flex items-start gap-3 rounded-card border bg-surface p-4 text-start transition-shadow disabled:cursor-not-allowed',
									checked
										? 'border-2 border-focus shadow-raised'
										: 'border-2 border-control enabled:hover:shadow-raised disabled:border-dashed disabled:border-line'
								) }
							>
								<Emblem muted={ ! v.available } />
								<span className="flex flex-col gap-1">
									<span className="flex items-center gap-2 font-semibold">
										{ t( `variants.${ v.id }.title` ) }
										{ ! v.available && (
											<span className="rounded-full bg-canvas px-2 py-0.5 text-xs font-medium text-muted">
												{ t( 'comingSoon' ) }
											</span>
										) }
									</span>
									<span className="text-sm text-muted">
										{ t( `variants.${ v.id }.blurb` ) }
									</span>
								</span>
							</button>
						);
					} ) }
				</div>
			</div>

			<Segmented< Opponent >
				label={ t( 'opponentLabel' ) }
				value={ opponent }
				onChange={ setOpponent }
				options={ [
					{ value: 'local', label: t( 'opponents.local' ) },
					{ value: 'ai', label: t( 'opponents.ai' ) },
					{
						value: 'online',
						label: t( 'opponents.online' ),
						disabled: ! online,
						hint: online ? undefined : t( 'onlineNotSetUpHint' ),
					},
				] }
			/>
			{ ! online && (
				<p className="-mt-6 text-sm text-muted">
					{ t( 'onlineNotSetUpNotice' ) }
				</p>
			) }

			<div className="grid gap-4 sm:grid-cols-2">
				<NameField
					label={ t( 'lightPlayer' ) }
					value={ blue }
					onChange={ setBlue }
					swatch="bg-checker-light border-checker-light-rim"
				/>
				{ opponent === 'ai' ? (
					<Segmented< Difficulty >
						label={ t( 'difficultyLabel' ) }
						value={ difficulty }
						onChange={ setDifficulty }
						options={ [
							{ value: 'easy', label: t( 'difficulties.easy' ) },
							{
								value: 'medium',
								label: t( 'difficulties.medium' ),
							},
							{ value: 'hard', label: t( 'difficulties.hard' ) },
						] }
					/>
				) : opponent === 'online' ? (
					<p className="self-end text-sm text-muted">
						{ t( 'onlineHint' ) }
					</p>
				) : (
					<NameField
						label={ t( 'darkPlayer' ) }
						value={ red }
						onChange={ setRed }
						swatch="bg-checker-dark border-checker-dark-rim"
					/>
				) }
			</div>
			{ opponent === 'ai' && (
				<p className="-mt-2 text-sm text-muted">
					{ t( 'aiHint' ) }
				</p>
			) }

			<div className="flex flex-wrap items-end gap-6">
				<Segmented< Length >
					label={ t( 'matchLengthLabel' ) }
					value={ length }
					onChange={ setLength }
					options={ [
						{ value: '1', label: t( 'lengths.1' ) },
						{ value: '3', label: t( 'lengths.3' ) },
						{ value: '5', label: t( 'lengths.5' ) },
						{ value: '7', label: t( 'lengths.7' ) },
					] }
				/>
				{ variant === 'backgammon' && (
					<Switch
						label={ t( 'doublingCube' ) }
						checked={ cube && length !== '1' }
						onChange={ setCube }
						disabled={ length === '1' }
						className="pb-2"
					/>
				) }
			</div>

			{ variant === 'triktrak' && (
				<fieldset className="flex flex-col gap-5 rounded-card border-2 border-line p-4">
					<legend className="px-1 text-xs font-medium uppercase tracking-wide text-muted">
						{ t( 'triktrakRules.legend' ) }
					</legend>
					<div className="flex flex-wrap gap-6">
						<Segmented< Rerolls >
							label={ t( 'triktrakRules.bonusRollsLabel' ) }
							value={ rerolls }
							onChange={ setRerolls }
							options={ [
								{
									value: 'unlimited',
									label: t( 'triktrakRules.rerolls.unlimited' ),
								},
								{
									value: '1',
									label: t( 'triktrakRules.rerolls.1' ),
								},
								{
									value: '2',
									label: t( 'triktrakRules.rerolls.2' ),
								},
							] }
						/>
						<Segmented< PerPoint >
							label={ t( 'triktrakRules.perPointLabel' ) }
							value={ perPoint }
							onChange={ setPerPoint }
							options={ [
								{
									value: 'none',
									label: t( 'triktrakRules.perPoint.none' ),
								},
								{
									value: '5',
									label: t( 'triktrakRules.perPoint.5' ),
								},
								{
									value: '3',
									label: t( 'triktrakRules.perPoint.3' ),
								},
							] }
						/>
					</div>
					<div className="flex flex-col gap-3">
						<Switch
							label={ t( 'triktrakRules.onlyIfCompleted' ) }
							checked={ onlyIfCompleted }
							onChange={ setOnlyIfCompleted }
						/>
						<Switch
							label={ t( 'triktrakRules.enterOnDoubles' ) }
							checked={ enterOnDoubles }
							onChange={ setEnterOnDoubles }
						/>
						<Switch
							label={ t( 'triktrakRules.finalTurn' ) }
							checked={ finalTurn }
							onChange={ setFinalTurn }
						/>
					</div>
				</fieldset>
			) }

			<div className="flex flex-col gap-3">
				<div>
					<Button
						variant="primary"
						onClick={ start }
						disabled={ creating }
						className="min-h-11 px-6 text-base"
					>
						{ opponent === 'online'
							? creating
								? t( 'actions.creatingRoom' )
								: t( 'actions.createRoom' )
							: t( 'actions.startGame' ) }
					</Button>
				</div>
				{ createError && (
					<p role="alert" className="text-sm text-danger">
						{ createError }
					</p>
				) }
			</div>

			{ online && (
				<form
					onSubmit={ join }
					className="flex flex-col gap-1.5 border-t border-line pt-6"
				>
					<label
						htmlFor="join-code"
						className="text-xs font-medium uppercase tracking-wide text-muted"
					>
						{ t( 'join.label' ) }
					</label>
					<p className="text-sm text-muted">
						{ t( 'join.description' ) }
					</p>
					<div className="flex gap-2">
						<input
							id="join-code"
							value={ joinCode }
							onChange={ ( e ) => setJoinCode( e.target.value ) }
							autoCapitalize="characters"
							autoComplete="off"
							maxLength={ 12 }
							className="min-h-11 w-40 rounded-control border border-control bg-surface px-3 font-mono uppercase tracking-widest outline-none focus-visible:ring-2 focus-visible:ring-focus"
						/>
						<Button
							type="submit"
							className="min-h-11"
							disabled={ ! joinCode.trim() }
						>
							{ t( 'actions.join' ) }
						</Button>
					</div>
				</form>
			) }
		</section>
	);
};
