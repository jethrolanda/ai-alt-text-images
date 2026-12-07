import wordpress from '@wordpress/eslint-plugin';

export default [
	{ ignores: [ 'build/**', 'eslint.config.mjs' ] },
	{
		files: [ '**/*.jsx' ],
		languageOptions: {
			parserOptions: {
				ecmaFeatures: { jsx: true },
			},
		},
	},
	...wordpress.configs.recommended,
	{
		files: [ 'src/**/*.jsx' ],
		rules: {
			'import/no-extraneous-dependencies': 'off',
			'import/no-unresolved': [ 'error', { ignore: [ '^@wordpress/' ] } ],
		},
	},
];
