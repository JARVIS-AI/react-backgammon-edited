import { beforeEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { ActionBar } from '../../components/ActionBar';
import { Board } from '../../components/Board';
import { CubeDialog } from '../../components/CubeDialog';
import { DiceTray, ModeSwitch } from '../../components/DiceTray';
import { Game } from '../../components/Game';
import { GameOverDialog } from '../../components/GameOverDialog';
import { PlayerCard } from '../../components/PlayerCard';
import { RoomScreen } from '../../components/RoomScreen';
import { Toast } from '../../components/Toast';
import { makeStore } from '../../data/createStore';
import { loadSnapshot, newGame } from '../../data/gameSlice';
import { joinedRoom } from '../../data/netSlice';
import { selectLegalSteps } from '../../data/selectors';
import { configureSession } from '../../data/sessionSlice';
import { registerOnlineHolder } from '../../data/store';
import { setHint, setMode, setPreview } from '../../data/uiSlice';
import type { GameResult, GameState } from '../../engine/types';
import { useRouter } from '../../i18n/navigation';
import { createOnlineDriver } from '../../net/onlineDriver';
import { createOnlineHolder } from '../../net/onlineGame';
import { scripted } from '../../runtime/rng';
import { MessageType, NoticeStatusType } from '../../types';
import { P1, P2 } from '../engine/fixtures';
import { fakeNetwork } from '../net/fakeNetwork';
import { render, screen, waitFor } from './intl';

const ATTRIBUTES = [ 'aria-label', 'title', 'placeholder', 'alt' ];

/** Everything a player can read or hear that still has Latin letters or digits. */
const untranslated = ( allowed: string[] = [] ): string[] => {
	const found: string[] = [];
	const walk = document.createTreeWalker(
		document.body,
		NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT
	);
	for ( let node = walk.nextNode(); node; node = walk.nextNode() ) {
		if ( node instanceof Element )
			for ( const name of ATTRIBUTES )
				found.push( node.getAttribute( name ) ?? '' );
		else found.push( node.textContent ?? '' );
	}
	return found.filter( ( text ) =>
		/[A-Za-z0-9]/.test(
			allowed.reduce(
				( rest, word ) => rest.replaceAll( word, '' ),
				text
			)
		)
	);
};

const NAMES = {
	[ P1 ]: { kind: 'human' as const, name: 'نیلس' },
	[ P2 ]: { kind: 'human' as const, name: 'آنا' },
};

const inGame = ( state: Partial< GameState > = {}, matchTarget = 3 ) => {
	const store = makeStore();
	store.dispatch( configureSession( { players: NAMES, matchTarget } ) );
	store.dispatch( newGame( { variant: 'backgammon' } ) );
	store.dispatch(
		loadSnapshot( {
			snapshot: {
				...store.getState().game.state,
				phase: 'moving',
				player: P1,
				firstMover: P1,
				roll: [ 5, 3 ],
				dice: [ 5, 3 ],
				...state,
			},
		} )
	);
	return store;
};

const show = ( store: ReturnType< typeof makeStore >, ui: React.ReactNode ) =>
	render( <Provider store={ store }>{ ui }</Provider>, 'fa' );

describe( 'the game screens in Persian', () => {
	it( 'has no English left on the board, the cards, the dice and the actions', () => {
		const store = inGame();
		const step = selectLegalSteps( store.getState() )[ 0 ];
		store.dispatch(
			setPreview( { checkerId: step.checkerId, options: [ step ] } )
		);
		show(
			store,
			<>
				<Board />
				<PlayerCard player={ P1 } />
				<PlayerCard player={ P2 } compact />
				<DiceTray />
				<ActionBar extra={ <ModeSwitch /> } />
			</>
		);
		expect( untranslated() ).toEqual( [] );
		expect(
			screen.getByRole( 'button', { name: 'واگرد' } )
		).toBeInTheDocument();
		expect(
			screen.getByRole( 'region', { name: 'نیلس' } )
		).toHaveTextContent( '۱۶۷ پیپ' );
	} );

	it( 'has no English left when choosing dice or waiting to roll', () => {
		const store = inGame( { dice: [ 3 ] } );
		store.dispatch( setMode( 'advanced' ) );
		const view = show( store, <DiceTray /> );
		expect( untranslated() ).toEqual( [] );
		view.unmount();

		show(
			inGame( { phase: 'awaiting-roll', roll: null, dice: [] } ),
			<>
				<DiceTray />
				<ActionBar />
			</>
		);
		expect(
			screen.getByRole( 'button', { name: 'ریختن تاس' } )
		).toBeInTheDocument();
		expect(
			screen.getByRole( 'button', { name: 'دوبل' } )
		).toBeInTheDocument();
		expect( untranslated() ).toEqual( [] );
	} );

	it( 'names the players and offers a game before one is set up', () => {
		vi.stubGlobal( 'matchMedia', () => ( {
			matches: false,
			addEventListener: () => {},
			removeEventListener: () => {},
		} ) );
		show( makeStore(), <Game /> );
		vi.unstubAllGlobals();
		expect(
			screen.getByRole( 'region', { name: 'روشن' } )
		).toBeInTheDocument();
		expect(
			screen.getByRole( 'region', { name: 'تیره' } )
		).toBeInTheDocument();
		expect( untranslated() ).toEqual( [] );
	} );

	it.each( Object.entries( MessageType ) )(
		'translates the notice %s',
		( _key, message ) => {
			const store = makeStore();
			store.dispatch(
				setHint( { message, status: NoticeStatusType.ERROR } )
			);
			show( store, <Toast /> );
			expect( screen.getByRole( 'status' ) ).toHaveTextContent( /[آ-ی]/ );
			expect( untranslated() ).toEqual( [] );
		}
	);

	it( 'asks before resigning, in Persian', async () => {
		show(
			inGame( { cube: { value: 2, owner: P2, offered: false } } ),
			<ActionBar />
		);
		await userEvent.click(
			screen.getByRole( 'button', { name: 'تسلیم' } )
		);
		expect( screen.getByRole( 'dialog' ) ).toHaveTextContent( '۲ امتیاز' );
		expect( untranslated() ).toEqual( [] );
	} );

	it( 'offers a double in Persian', () => {
		show(
			inGame( {
				phase: 'awaiting-roll',
				roll: null,
				dice: [],
				cube: { value: 2, owner: P1, offered: true },
			} ),
			<>
				<PlayerCard player={ P1 } />
				<CubeDialog />
			</>
		);
		expect( screen.getByRole( 'dialog' ) ).toHaveTextContent( '۴' );
		expect( untranslated() ).toEqual( [] );
	} );

	const RESULTS: GameResult[] = [
		...(
			[ 'single', 'gammon', 'backgammon', 'resign', 'drop' ] as const
		 ).map( ( kind ) => ( { winner: P1, points: 2, kind } ) ),
		{ winner: null, points: 0, kind: 'stalemate' },
		{ winner: null, points: 0, kind: 'draw' },
	];
	it.each( RESULTS )( 'announces the result $kind in Persian', ( result ) => {
		show(
			inGame( { phase: 'over', player: null, result } ),
			<GameOverDialog />
		);
		expect( screen.getByRole( 'dialog' ) ).toBeInTheDocument();
		expect( untranslated() ).toEqual( [] );
	} );

	it( 'reports an online rematch that fails, in Persian', async () => {
		const store = inGame( {
			phase: 'over',
			player: null,
			result: { winner: P1, points: 1, kind: 'single' },
		} );
		store.dispatch(
			joinedRoom( {
				roomCode: 'K7QM2X',
				roomId: 'r',
				gameId: 'g',
				role: 'host',
				seat: P1,
				status: 'playing',
				version: 1,
			} )
		);
		const holder = createOnlineHolder();
		const transport = {
			...fakeNetwork( scripted( [] ) ).transportFor( 'host' ),
			rematch: () => Promise.reject( new Error( 'down' ) ),
		};
		holder.current = { transport } as unknown as typeof holder.current;
		registerOnlineHolder( store, holder );
		show( store, <GameOverDialog /> );
		await userEvent.click(
			screen.getByRole( 'button', { name: 'بازی بعدی' } )
		);
		expect( await screen.findByRole( 'alert' ) ).toHaveTextContent(
			'شروع نشد'
		);
		expect( untranslated() ).toEqual( [] );
	} );

	it( 'says whether the remote player is there, in Persian', () => {
		const store = inGame();
		store.dispatch(
			configureSession( {
				players: { ...NAMES, [ P2 ]: { kind: 'remote', name: 'آنا' } },
				matchTarget: 3,
			} )
		);
		show( store, <PlayerCard player={ P2 } /> );
		expect( screen.getByText( 'آفلاین' ) ).toBeInTheDocument();
		expect( untranslated() ).toEqual( [] );
	} );

	it( 'returns to the start screen in the same language', async () => {
		show(
			inGame( {
				phase: 'over',
				player: null,
				result: { winner: P1, points: 1, kind: 'single' },
			} ),
			<GameOverDialog />
		);
		await userEvent.click(
			screen.getByRole( 'button', { name: 'صفحه شروع' } )
		);
		// The app's own router keeps the locale; Next's plain one would not.
		expect( useRouter().push ).toHaveBeenCalledWith( '/' );
	} );
} );

describe( 'the room screens in Persian', () => {
	let net: ReturnType< typeof fakeNetwork >;
	let code: string;

	beforeEach( async () => {
		net = fakeNetwork( scripted( [ 6, 1 ] ) );
		( { code } = await net.transportFor( 'host' ).createRoom( {
			variant: 'backgammon',
			options: { cube: false },
			matchTarget: 3,
			name: 'نیلس',
		} ) );
	} );

	const visit = (
		userId: string,
		room = code,
		signIn = async () => userId
	) => {
		const holder = createOnlineHolder();
		const store = makeStore( {
			middleware: [
				createOnlineDriver( holder, { rollDelay: 0 } ).middleware,
			],
		} );
		const deps = {
			transport: net.transportFor( userId ),
			signIn,
			holder,
			pollMs: 20,
		};
		return show( store, <RoomScreen code={ room } deps={ deps } /> );
	};

	it( 'shows the lobby', async () => {
		visit( 'host' );
		expect(
			await screen.findByRole( 'button', { name: 'کپی لینک' } )
		).toBeInTheDocument();
		expect(
			untranslated( [
				`${ window.location.origin }/room/${ code }`,
				code,
			] )
		).toEqual( [] );
	} );

	it( 'shows the invitation with a Persian default name', async () => {
		visit( 'guest' );
		expect( await screen.findByLabelText( 'نام شما' ) ).toHaveValue(
			'تیره'
		);
		expect( screen.getByRole( 'heading' ) ).toHaveTextContent( 'تخته نرد' );
		expect( untranslated() ).toEqual( [] );
	} );

	it( 'explains a full room, an unknown room and a failed connection', async () => {
		await net.transportFor( 'guest' ).joinRoom( code, 'آنا' );
		const full = visit( 'stranger' );
		expect( await screen.findByRole( 'heading' ) ).toHaveTextContent(
			'پر است'
		);
		expect( untranslated( [ code ] ) ).toEqual( [] );
		full.unmount();

		const unknown = visit( 'stranger', 'ZZZZZZ' );
		expect( screen.getByRole( 'status' ) ).toHaveTextContent( 'ZZZZZZ' );
		expect( untranslated( [ 'ZZZZZZ' ] ) ).toEqual( [] );
		expect( await screen.findByRole( 'heading' ) ).toHaveTextContent(
			'پیدا نشد'
		);
		expect( untranslated( [ 'ZZZZZZ' ] ) ).toEqual( [] );
		unknown.unmount();

		visit( 'stranger', code, () => Promise.reject( new Error( 'down' ) ) );
		await waitFor( () =>
			expect(
				screen.getByRole( 'button', { name: 'تلاش دوباره' } )
			).toBeInTheDocument()
		);
		expect( untranslated( [ 'SERVER_ERROR' ] ) ).toEqual( [] );
	} );

	it( 'explains a site without a game server', () => {
		vi.stubEnv( 'NEXT_PUBLIC_SUPABASE_URL', '' );
		vi.stubEnv( 'NEXT_PUBLIC_SUPABASE_ANON_KEY', '' );
		show( makeStore(), <RoomScreen code={ code } /> );
		vi.unstubAllEnvs();
		expect( screen.getByRole( 'heading' ) ).toHaveTextContent( 'آنلاین' );
		expect( untranslated() ).toEqual( [] );
	} );
} );
