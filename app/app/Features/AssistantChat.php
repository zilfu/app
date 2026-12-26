<?php

namespace App\Features;

use App\Features\Concerns\OpensToEveryone;

class AssistantChat
{
    use OpensToEveryone;

    public string $name = 'assistant';

    public const LABEL = 'Assistant';

    public const DESCRIPTION = 'The chat page that can look things up and schedule posts. It also needs an AI provider key on the server.';
}
