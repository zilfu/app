<?php

namespace App\Actions;

use Illuminate\Http\Request;
use Illuminate\Support\Str;

/**
 * Flashes an analytics event to the session, so the browser sends it to PostHog
 * under the visitor's own consent.
 *
 * The one-shot id prevents a double capture when the browser goes back. Does
 * nothing on API requests.
 */
class CaptureProductEvent
{
    /**
     * @param  array<string, mixed>  $properties
     * @return string|null The event's id, or null when nothing was flashed.
     */
    public function handle(Request $request, string $name, array $properties = []): ?string
    {
        if (! $request->hasSession()) {
            return null;
        }

        $events = $request->session()->get('ph_events', []);

        $id = (string) Str::uuid();

        $events[] = [
            'id' => $id,
            'name' => $name,
            'properties' => $properties,
        ];

        $request->session()->flash('ph_events', $events);

        return $id;
    }
}
