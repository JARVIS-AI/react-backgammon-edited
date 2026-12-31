import type { NextConfig } from 'next';
import path from 'node:path';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const lanHosts = process.env.DEV_LAN_HOSTS
	?.split( ',' )
	.map( ( host ) => host.trim() )
	.filter( Boolean ) ?? [];

const nextConfig: NextConfig = {
	// Pin the workspace root so Turbopack does not pick a lockfile from a
	// parent directory.
	turbopack: {
		root: path.resolve( import.meta.dirname ),
	},
	devIndicators: {
		position: 'bottom-right',
	},
	// Phones on the local network may open the dev server, for example
	// DEV_LAN_HOSTS=192.168.1.215 pnpm dev (comma-separated hosts).
	allowedDevOrigins: [ '192.168.200.35','192.168.5.101','192.168.5.100','192.168.1.7','172.20.10.3', ...lanHosts ],
};

export default withNextIntl(nextConfig);
