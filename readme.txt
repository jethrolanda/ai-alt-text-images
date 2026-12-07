=== AI Alt Text Images ===
Contributors: jethrolanda
Tags: accessibility, alt-text, images, ai, media-library
Requires at least: 7.0.0
Tested up to: 7.1.5
Requires PHP: 7.4
Stable tag: 1.0.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Generate and manage image alt text using a connected WordPress AI provider.

== Description ==

AI Alt Text Images helps users review media library images and add accessible alt text.

* Browse images in the Media Library in pages of 20.
* Generate an alt text suggestion for an image and review it before saving.
* Generate alt text in bulk for all images or only images missing alt text.

AI generation requires the WordPress AI Client and a configured AI Connector that supports image input. Provider usage may incur charges.

== Installation ==

1. Upload the `ai-alt-text-images` folder to the `/wp-content/plugins/` directory, or install the plugin through WordPress.
2. Activate the plugin through the **Plugins** menu.
3. Configure an image-capable AI Connector in **Settings → Connectors**.
4. Open **Tools → AI Alt Text Images**.

== Frequently Asked Questions ==

= Does generating a suggestion save it immediately? =

No. For a single image, review the generated suggestion and select **Save alt text**. Bulk generation saves suggestions as it processes images after you confirm the operation.

= Can I choose which images are processed in bulk? =

Yes. Choose all images, which can replace existing alt text, or only images with empty alt text. The plugin scans the library and shows the number of images before asking for confirmation. Processing is sequential and can be stopped between images.

= Which AI provider does the plugin use? =

The plugin uses the AI Connector configured on your site. The connector must support image input. Review the provider's privacy terms and usage costs before generating alt text.

== Privacy ==

No image is sent to an AI provider until a user requests single-image generation or confirms a bulk generation. The selected image is sent through the configured WordPress AI Connector to its provider for processing. The connector and provider determine how submitted data is handled; review their privacy policies and terms. Bulk generation sends one image per request and may incur provider charges.

== Changelog ==

= 1.0.0 =
* Initial release.
