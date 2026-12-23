<x-mail::message>
# Weekly digest for {{ $organization }}

@if ($quiet)
No posts went out this week. Schedule your next ones now, and {{ config('app.name') }} will publish them for you.

<x-mail::button :url="$url">
Schedule your posts
</x-mail::button>
@else
**{{ $published }}** published this week{{ $publishedChange }}.

@foreach ($spaces as $space)
@if ($showSpaces)
## {{ $space['name'] }}

@endif
@foreach ($space['accounts'] as $account)
**{{ $account['heading'] }}**

- {{ $account['published'] }}
@if ($account['interactions'] !== null)
- {{ $account['interactions'] }}
@endif
@if ($account['followers'] !== null)
- {{ $account['followers'] }}
@endif

@endforeach
@endforeach
@if ($failed > 0)
**{{ $failed }}** {{ $failed === 1 ? 'post' : 'posts' }} failed and {{ $failed === 1 ? 'needs' : 'need' }} a look.

@endif
<x-mail::button :url="$url">
Open {{ config('app.name') }}
</x-mail::button>
@endif

<x-mail::subcopy>
You get this email every Saturday. [Turn off the weekly digest]({{ $unsubscribeUrl }})
</x-mail::subcopy>
</x-mail::message>
