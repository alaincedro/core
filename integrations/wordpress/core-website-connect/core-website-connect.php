<?php
/**
 * Plugin Name: Core Website Connect
 * Description: Send WordPress contact form enquiries to the Core Website Inbox.
 * Version: 1.0.0
 * Requires at least: 6.0
 * Requires PHP: 7.4
 * Author: Core
 * License: GPL-2.0-or-later
 */

if (!defined('ABSPATH')) {
    exit;
}

final class Core_Website_Connect {
    private const OPTION_KEY = 'core_website_connect_api_key';
    private const API_URL = 'https://core.crt.rw/api/website/v1/submissions';

    public function __construct() {
        add_shortcode('core_website_contact_form', [$this, 'render_form']);
        add_action('admin_menu', [$this, 'add_settings_page']);
        add_action('admin_init', [$this, 'register_settings']);
        add_action('admin_post_core_website_submit', [$this, 'handle_submission']);
        add_action('admin_post_nopriv_core_website_submit', [$this, 'handle_submission']);
    }

    public function add_settings_page(): void {
        add_options_page(
            'Core Website Connect',
            'Core Website Connect',
            'manage_options',
            'core-website-connect',
            [$this, 'render_settings']
        );
    }

    public function register_settings(): void {
        register_setting('core_website_connect', self::OPTION_KEY, [
            'type' => 'string',
            'sanitize_callback' => [$this, 'sanitize_api_key'],
            'default' => '',
        ]);
    }

    public function sanitize_api_key($value): string {
        $value = trim((string) $value);
        if ($value === '') {
            return (string) get_option(self::OPTION_KEY, '');
        }
        return preg_match('/^core_live_[a-f0-9]{64}$/', $value) ? $value : '';
    }

    public function render_settings(): void {
        if (!current_user_can('manage_options')) {
            return;
        }
        $configured = get_option(self::OPTION_KEY, '') !== '';
        ?>
        <div class="wrap">
            <h1>Core Website Connect</h1>
            <p>Paste the server API key created for this WordPress website in Core. The key is stored in WordPress settings and is never printed into the public page.</p>
            <form method="post" action="options.php">
                <?php settings_fields('core_website_connect'); ?>
                <table class="form-table" role="presentation">
                    <tr>
                        <th scope="row"><label for="<?php echo esc_attr(self::OPTION_KEY); ?>">Core server API key</label></th>
                        <td>
                            <input
                                type="password"
                                id="<?php echo esc_attr(self::OPTION_KEY); ?>"
                                name="<?php echo esc_attr(self::OPTION_KEY); ?>"
                                value=""
                                class="regular-text"
                                autocomplete="new-password"
                                placeholder="<?php echo $configured ? esc_attr('Configured — enter a new key to replace') : esc_attr('core_live_…'); ?>"
                            />
                            <p class="description">Leave blank to keep the existing key. Saving a new key replaces the current one. Never share this key with visitors.</p>
                        </td>
                    </tr>
                </table>
                <?php submit_button('Save API key'); ?>
            </form>
            <p><strong>Form shortcode:</strong> <code>[core_website_contact_form]</code></p>
        </div>
        <?php
    }

    public function render_form(): string {
        $notice = isset($_GET['core_wc_status']) ? sanitize_key(wp_unslash($_GET['core_wc_status'])) : '';
        ob_start();
        if ($notice === 'sent') {
            echo '<p role="status">Thank you. Your message has been sent.</p>';
        } elseif ($notice === 'error') {
            echo '<p role="alert">Your message could not be sent. Please try again later.</p>';
        }
        ?>
        <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>">
            <input type="hidden" name="action" value="core_website_submit" />
            <?php wp_nonce_field('core_website_submit', 'core_website_nonce'); ?>
            <p>
                <label>Name<br /><input type="text" name="core_name" maxlength="120" required autocomplete="name" /></label>
            </p>
            <p>
                <label>Email<br /><input type="email" name="core_email" maxlength="254" autocomplete="email" /></label>
            </p>
            <p>
                <label>Company<br /><input type="text" name="core_company" maxlength="120" autocomplete="organization" /></label>
            </p>
            <p>
                <label>Phone<br /><input type="tel" name="core_phone" maxlength="40" autocomplete="tel" /></label>
            </p>
            <p>
                <label>Message<br /><textarea name="core_message" maxlength="3000" required rows="5"></textarea></label>
            </p>
            <p>
                <label><input type="checkbox" name="core_consent" value="1" required /> I agree that my information may be used to respond to this enquiry.</label>
            </p>
            <p aria-hidden="true" style="position:absolute;left:-10000px;width:1px;height:1px;overflow:hidden;">
                <label>Leave this field empty <input type="text" name="core_website" tabindex="-1" autocomplete="off" /></label>
            </p>
            <p><button type="submit">Send enquiry</button></p>
        </form>
        <?php
        return (string) ob_get_clean();
    }

    public function handle_submission(): void {
        if (
            !isset($_POST['core_website_nonce']) ||
            !wp_verify_nonce(sanitize_text_field(wp_unslash($_POST['core_website_nonce'])), 'core_website_submit')
        ) {
            $this->redirect_with_status('error');
        }

        if (!empty($_POST['core_website'])) {
            $this->redirect_with_status('sent');
        }

        $name = isset($_POST['core_name']) ? sanitize_text_field(wp_unslash($_POST['core_name'])) : '';
        $email = isset($_POST['core_email']) ? sanitize_email(wp_unslash($_POST['core_email'])) : '';
        $company = isset($_POST['core_company']) ? sanitize_text_field(wp_unslash($_POST['core_company'])) : '';
        $phone = isset($_POST['core_phone']) ? sanitize_text_field(wp_unslash($_POST['core_phone'])) : '';
        $message = isset($_POST['core_message']) ? sanitize_textarea_field(wp_unslash($_POST['core_message'])) : '';
        $consent = isset($_POST['core_consent']) && wp_unslash($_POST['core_consent']) === '1';
        $api_key = (string) get_option(self::OPTION_KEY, '');

        if (
            strlen($name) < 2 || strlen($name) > 120 ||
            ($email !== '' && !is_email($email)) ||
            strlen($company) > 120 || strlen($phone) > 40 ||
            strlen($message) < 2 || strlen($message) > 3000 ||
            !$consent || !preg_match('/^core_live_[a-f0-9]{64}$/', $api_key)
        ) {
            $this->redirect_with_status('error');
        }

        $referer = wp_get_referer();
        $source_url = $referer ? esc_url_raw($referer) : home_url('/');
        $response = wp_remote_post(self::API_URL, [
            'timeout' => 12,
            'headers' => [
                'Authorization' => 'Bearer ' . $api_key,
                'Content-Type' => 'application/json',
                'Idempotency-Key' => wp_generate_uuid4(),
            ],
            'body' => wp_json_encode([
                'name' => $name,
                'email' => $email,
                'company' => $company,
                'phone' => $phone,
                'message' => $message,
                'sourceUrl' => $source_url,
                'consent' => true,
            ]),
        ]);

        if (is_wp_error($response) || wp_remote_retrieve_response_code($response) < 200 || wp_remote_retrieve_response_code($response) >= 300) {
            $this->redirect_with_status('error');
        }

        $this->redirect_with_status('sent');
    }

    private function redirect_with_status(string $status): void {
        $referer = wp_get_referer();
        $target = $referer ? $referer : home_url('/');
        $target = add_query_arg('core_wc_status', $status, $target);
        wp_safe_redirect($target);
        exit;
    }
}

new Core_Website_Connect();
