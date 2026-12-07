<?php

namespace AATI\Plugin;

defined( 'ABSPATH' ) || exit;

/**
 * Registers the plugin's media alt text page.
 */
class Menu {
	/**
	 * Menu instance.
	 *
	 * @var Menu|null
	 */
	private static $instance = null;

	/**
	 * Register the admin menu hook.
	 */
	private function __construct() {
		add_action( 'admin_menu', array( $this, 'register_menu' ) );
	}

	/**
	 * Add the plugin page under Tools.
	 */
	public function register_menu() {
		add_management_page(
			__( 'AI Alt Text Images', 'ai-alt-text-images' ),
			__( 'AI Alt Text Images', 'ai-alt-text-images' ),
			'upload_files',
			'ai-alt-text-images',
			array( $this, 'render_page' )
		);
	}

	/**
	 * Get the menu instance.
	 *
	 * @return Menu
	 */
	public static function instance() {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}

		return self::$instance;
	}

	/**
	 * Render the admin app container.
	 */
	public function render_page() {
		if ( ! current_user_can( 'upload_files' ) ) {
			return;
		}

		printf(
			'<div class="wrap" id="aati-admin-app">%s</div>',
			esc_html__( 'Loading…', 'ai-alt-text-images' )
		);
	}
}
