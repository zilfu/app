<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Redirect Domains
    |--------------------------------------------------------------------------
    |
    | The hosts an OAuth client may return users to. Anyone can register a
    | client, so this list is what keeps the others out. A client is refused
    | when any of its addresses is missing here.
    |
    | Localhost stands for programs on the person's own computer, such as Claude
    | Code and most editors.
    |
    */

    'redirect_domains' => [
        'https://claude.ai',
        'https://claude.com',
        'https://chatgpt.com',
        'https://www.cursor.com',
        'https://vscode.dev',
        'https://insiders.vscode.dev',
        'http://localhost',
        'http://127.0.0.1',
    ],

    /*
    |--------------------------------------------------------------------------
    | Allowed Custom Schemes
    |--------------------------------------------------------------------------
    |
    | The URL schemes of desktop apps that return through an address only they
    | can open. A scheme has no host to check, so only add one for an app that
    | needs it.
    |
    */

    'custom_schemes' => [
        'cursor',
        'warp',
    ],

    /*
    |--------------------------------------------------------------------------
    | Allowed Origins
    |--------------------------------------------------------------------------
    |
    | The websites whose pages may call the MCP server. This app, localhost and
    | requests without an origin are always allowed.
    |
    */

    'allowed_origins' => [
        'https://claude.ai',
        'https://claude.com',
        'https://chatgpt.com',
    ],

    /*
    |--------------------------------------------------------------------------
    | Authorization Server
    |--------------------------------------------------------------------------
    |
    | Here you may configure the OAuth authorization server issuer identifier
    | per RFC 8414. This value appears in your protected resource and auth
    | server metadata endpoints. When null, this defaults to `url('/')`.
    |
    */

    'authorization_server' => null,

];
