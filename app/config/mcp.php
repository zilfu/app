<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Redirect Domains
    |--------------------------------------------------------------------------
    |
    | Which hosts a dynamically registered OAuth client may send users back to
    | after they approve the connection. The package ships "*"; an allow-list
    | is the point of the setting, since /oauth/register is unauthenticated by
    | design and anyone may create a client.
    |
    | A client that registers several addresses is refused if one of them is
    | missing here. Cursor sends its web and app addresses together, and VS
    | Code sends vscode.dev next to its local one, so those hosts have to stay
    | even though most sign-ins return to localhost.
    |
    | Localhost is a program on the person's own computer: Claude Code, Codex,
    | Gemini CLI and most editors. The consent screen says so, because any
    | program there can claim any name.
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
    | Desktop apps that return through an address only they open (RFC 8252),
    | such as cursor://anysphere.cursor-mcp/oauth/callback and
    | warp://mcp/oauth2callback. A scheme has no host to check, so add one only
    | for an app that needs it.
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
    | Sites whose own pages may call the MCP server. Requests that name any
    | other origin get a 403. Programs and servers send no origin and always
    | pass, and so do this app and localhost.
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
