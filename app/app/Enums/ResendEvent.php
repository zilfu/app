<?php

namespace App\Enums;

/**
 * The events the app sends to Resend.
 *
 * The automations at Resend listen for these exact names, so renaming one
 * breaks them.
 */
enum ResendEvent: string
{
    case UserCreated = 'user.created';
    case AccountConnected = 'account.connected';
    case PostCreated = 'post.created';
    case TrialStarted = 'trial.started';

    /** A trialist added a card, so the trial will convert. */
    case TrialConverted = 'trial.converted';

    /** The trial ended without converting. */
    case TrialEnded = 'trial.ended';
}
