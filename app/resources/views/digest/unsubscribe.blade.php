<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex,nofollow">
    <title>Weekly digest — {{ config('app.name') }}</title>

    <link rel="icon" type="image/x-icon" href="{{ asset('favicon.ico') }}">
    <meta name="theme-color" content="#ff5a36">

    <style>
        :root {
            --brand: #ff5a36;
            --ink: #18181b;
            --muted: #71717a;
            --line: #e4e4e7;
            --bg: #fafafa;
        }

        * {
            box-sizing: border-box;
        }

        body {
            margin: 0;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 1.5rem;
            background: var(--bg);
            color: var(--ink);
            font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
        }

        .card {
            width: 100%;
            max-width: 26rem;
            background: #fff;
            border: 1px solid var(--line);
            border-radius: 1rem;
            padding: 2rem;
            box-shadow: 0 1px 2px rgba(0, 0, 0, .04), 0 8px 24px rgba(0, 0, 0, .06);
        }

        .brand {
            font-weight: 700;
            font-size: .95rem;
            letter-spacing: -.01em;
            color: var(--brand);
        }

        h1 {
            font-size: 1.4rem;
            line-height: 1.2;
            letter-spacing: -.02em;
            margin: 1rem 0 .5rem;
        }

        p {
            margin: 0 0 1rem;
            color: var(--muted);
            font-size: .95rem;
            line-height: 1.5;
        }

        button {
            width: 100%;
            font: inherit;
            font-weight: 600;
            padding: .7rem 1rem;
            border-radius: .65rem;
            cursor: pointer;
            background: var(--brand);
            border: 1px solid var(--brand);
            color: #fff;
        }
    </style>
</head>

<body>
    <main class="card">
        <div class="brand">{{ config('app.name') }}</div>
        @if ($done)
            <h1>The weekly digest is off</h1>
            <p>{{ $organization }} will not get the Saturday digest any more. You can turn it back on in your organization settings.</p>
        @else
            <h1>Turn off the weekly digest?</h1>
            <p>{{ $organization }} will stop getting the Saturday digest. Alerts about failed posts and billing emails keep coming.</p>
            <form method="post" action="{{ $action }}">
                <button type="submit">Turn off the weekly digest</button>
            </form>
        @endif
    </main>
</body>

</html>
