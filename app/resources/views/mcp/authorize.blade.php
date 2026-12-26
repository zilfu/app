{{--
    The consent screen shown when an assistant connects to an account. The $site
    variable is where the answer goes, or null for a program on their computer.
--}}
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">

<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex,nofollow">

    <title>Authorize {{ $assistant }} — {{ config('app.name') }}</title>

    <link rel="icon" type="image/x-icon" href="{{ asset('favicon.ico') }}">
    <link rel="apple-touch-icon" sizes="180x180" href="{{ asset('apple-touch-icon.png') }}">

    {{-- Apply the dark theme before the first paint, as the app shell does. --}}
    <script>
        (function() {
            try {
                var appearance = JSON.parse(localStorage.getItem('appearance') || '"light"');
                var dark = appearance === 'dark' || (appearance === 'system' &&
                    window.matchMedia('(prefers-color-scheme: dark)').matches);
                if (dark) document.documentElement.classList.add('dark');
            } catch (e) {}
        })();
    </script>

    @vite(['resources/css/app.css'])
</head>

<body class="font-sans antialiased bg-background text-foreground">
    <div class="min-h-screen flex items-center justify-center p-4">
        <div class="w-full max-w-md rounded-xl border bg-card text-card-foreground shadow-sm">
            <div class="p-6 space-y-2">
                <h1 class="text-xl font-semibold tracking-tight">
                    Connect {{ $assistant }} to {{ config('app.name') }}?
                </h1>

                <p class="text-sm text-muted-foreground">
                    {{ $assistant }} is asking to use your {{ config('app.name') }} account.
                    You can disconnect it at any time in Settings → AI agents.
                </p>
            </div>

            <div class="px-6 pb-6 space-y-4">
                <div class="rounded-lg border bg-muted/50 p-4">
                    <p class="text-xs text-muted-foreground">Signed in as</p>
                    <p class="text-sm font-medium">{{ $user->email }}</p>
                </div>

                @if (count($scopes) > 0)
                    <div class="space-y-2">
                        <p class="text-sm font-medium">It will be able to:</p>

                        <ul class="space-y-2">
                            @foreach ($scopes as $scope)
                                <li class="flex items-start gap-2 text-sm text-muted-foreground">
                                    <span class="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary"></span>
                                    <span>{{ $scope->description }}</span>
                                </li>
                            @endforeach
                        </ul>
                    </div>
                @endif

                {{-- A program on the computer can use any name, so only the person can vouch for it. --}}
                <p class="text-sm text-muted-foreground">
                    @if ($site)
                        You will return to <span class="font-medium text-foreground">{{ $site }}</span>.
                    @else
                        This request comes from <span class="font-medium text-foreground">a program on your
                            computer</span>. Authorize it only if you just started connecting it yourself.
                    @endif
                </p>
            </div>

            <div class="flex items-center gap-3 border-t p-6">
                <form method="POST" action="{{ route('passport.authorizations.deny') }}" class="flex-1">
                    @csrf
                    @method('DELETE')
                    <input type="hidden" name="state" value="">
                    <input type="hidden" name="client_id" value="{{ $client->id }}">
                    <input type="hidden" name="auth_token" value="{{ $authToken }}">

                    <button type="submit"
                        class="inline-flex h-10 w-full items-center justify-center whitespace-nowrap rounded-md border border-input bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                        Cancel
                    </button>
                </form>

                <form method="POST" action="{{ route('passport.authorizations.approve') }}" class="flex-1"
                    id="authorize-form">
                    @csrf
                    <input type="hidden" name="state" value="">
                    <input type="hidden" name="client_id" value="{{ $client->id }}">
                    <input type="hidden" name="auth_token" value="{{ $authToken }}">

                    <button type="submit" id="authorize-button"
                        class="inline-flex h-10 w-full items-center justify-center whitespace-nowrap rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50">
                        Authorize
                    </button>
                </form>
            </div>
        </div>
    </div>

    {{-- The code works only once, so the button cannot be pressed twice. --}}
    <script>
        document.getElementById('authorize-form').addEventListener('submit', function() {
            var button = document.getElementById('authorize-button');
            button.disabled = true;
            button.textContent = 'Authorizing…';
        });
    </script>
</body>

</html>
