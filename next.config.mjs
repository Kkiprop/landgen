/** @type {import('next').NextConfig} */
const config = {
	webpack: (webpackConfig, { dev }) => {
		if (dev) {
			// Work around unstable persistent cache output on Windows where dev
			// vendor chunks can reference missing @swc split files and break _next assets.
			webpackConfig.cache = false;
		}

		return webpackConfig;
	},
};

export default config;
