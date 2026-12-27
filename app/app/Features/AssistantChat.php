<?php

namespace App\Features;

use App\Features\Concerns\OpensToEveryone;

class AssistantChat
{
    use OpensToEveryone;

    public string $name = 'assistant';

    public const LABEL = 'Assistant';

    public const DESCRIPTION = 'The chat page. Needs an AI provider key.';
}
