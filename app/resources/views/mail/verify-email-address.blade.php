<x-mail::message>
# Confirm your email

Enter this code in {{ config('app.name') }} to confirm your email address and start for free. No credit card required.

<x-mail::panel>
<div style="font-size: 32px; font-weight: 700; letter-spacing: 6px; line-height: 1.2; text-align: center;">{{ $code }}</div>
</x-mail::panel>

Reading this on the device you signed up on? You can click the button instead.

<x-mail::button :url="$url">
Confirm email
</x-mail::button>

The code and the button expire in {{ $minutes }} minutes. If they have expired, sign in to {{ config('app.name') }} and ask for a new email.

If you didn't create an account, you can safely ignore this email.

Thanks,<br>
{{ config('app.name') }}
</x-mail::message>
