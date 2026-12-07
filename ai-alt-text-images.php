<?php

/**
 * Plugin Name: AI Alt Text Images
 * Description: Generate and manage alt text for media images using WordPress AI Connectors.
 * Version: 1.0.0
 * Author: Jethro Landa
 * Author URI: https://jethrolanda.vercel.app/
 * License: GPL-2.0-or-later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain: ai-alt-text-images
 * Domain Path: /languages/
 * Requires at least: 7.0.0
 * Requires PHP: 7.4
 */

defined( 'ABSPATH' ) || exit;

define( 'AATI_PLUGIN_DIR', plugin_dir_path( __FILE__ ) );
define( 'AATI_PLUGIN_URL', plugin_dir_url( __FILE__ ) );

require_once AATI_PLUGIN_DIR . 'inc/autoloader.php';
require_once AATI_PLUGIN_DIR . 'ai-alt-text-images.plugin.php';

AI_Alt_Text_Images::instance();
