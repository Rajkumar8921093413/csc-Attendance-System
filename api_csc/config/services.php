<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'resend' => [
        'key' => env('RESEND_KEY'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'whatsapp' => [
        'enabled' => env('WHATSAPP_ENABLED', true),
        'api_url' => env('WHATSAPP_API_URL', 'http://180.179.15.197/v23.0'),
        'phone_number_id' => env('WHATSAPP_PHONE_NUMBER_ID', '1040462359151663'),
        'access_token' => env('WHATSAPP_ACCESS_TOKEN'),
        'sender_number' => env('WHATSAPP_SENDER_NUMBER', '+91 75984 61840'),
        'header_logo_url' => env('WHATSAPP_HEADER_LOGO_URL', 'https://admin-csc.ramsenterprises.com/csc-logo.png'),
        'auto_direct_enquiry' => env('WHATSAPP_AUTO_DIRECT_ENQUIRY', true),
        'auto_new_admission' => env('WHATSAPP_AUTO_NEW_ADMISSION', true),
        'auto_birthday_wish' => filter_var(env('WHATSAPP_AUTO_BIRTHDAY_WISH', false), FILTER_VALIDATE_BOOLEAN),
        'webhook_verify_token' => env('WHATSAPP_WEBHOOK_VERIFY_TOKEN', 'csc_whatsapp_verify'),
    ],

];
