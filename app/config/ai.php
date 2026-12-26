<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Assistant Provider
    |--------------------------------------------------------------------------
    |
    | The AI provider behind the in-app assistant. Without an API key for it,
    | the page says that the assistant is not set up.
    |
    */

    'default' => env('AI_PROVIDER', 'anthropic'),

    /*
    |--------------------------------------------------------------------------
    | Assistant Model
    |--------------------------------------------------------------------------
    |
    | Leave unset to use the provider's own default text model.
    |
    */

    'model' => env('AI_MODEL'),

    /*
    |--------------------------------------------------------------------------
    | Providers
    |--------------------------------------------------------------------------
    |
    | The providers the assistant supports. This replaces the longer list of the
    | SDK.
    |
    */

    'providers' => [
        'anthropic' => [
            'driver' => 'anthropic',
            'key' => env('ANTHROPIC_API_KEY'),
            'url' => env('ANTHROPIC_URL', 'https://api.anthropic.com/v1'),
        ],

        'openai' => [
            'driver' => 'openai',
            'key' => env('OPENAI_API_KEY'),
            'url' => env('OPENAI_URL', 'https://api.openai.com/v1'),
            // OpenAI would otherwise keep every response for 30 days.
            'store' => false,
        ],

        'gemini' => [
            'driver' => 'gemini',
            'key' => env('GEMINI_API_KEY'),
            'url' => env('GEMINI_URL', 'https://generativelanguage.googleapis.com/v1beta/'),
        ],
    ],

];
