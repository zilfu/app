<x-mail::message>
# Choose a new password

Someone asked to reset the password of your {{ config('app.name') }} account. Click the button below to choose a new one.

<x-mail::button :url="$url">
Choose a new password
</x-mail::button>

This link works once and expires in {{ $minutes }} minutes.

If you didn't ask for this, you can safely ignore this email. Your password stays the same.

Thanks,<br>
{{ config('app.name') }}
</x-mail::message>
