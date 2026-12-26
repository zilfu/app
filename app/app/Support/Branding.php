<?php

namespace App\Support;

use App\Models\Space;
use Illuminate\Support\Facades\Storage;

/**
 * The brand shown on a client's report.
 *
 * Each organization has one for all its spaces. It isn't stored on the report,
 * so a change also applies to links that were already sent.
 */
final readonly class Branding
{
    public const DEFAULT_ACCENT = '#4f46e5';

    public function __construct(
        public string $name,
        public ?string $logo,
        public string $accent,
        public ?string $footer,
        public bool $hideZilfu,
    ) {}

    /**
     * Get the brand of a space's reports, which is its organization's over the
     * defaults.
     */
    public static function for(Space $space): self
    {
        $organization = $space->organization;
        $branding = $organization?->branding ?? [];

        return new self(
            name: self::string($organization?->name) ?? config('app.name'),
            logo: self::string($branding['logo'] ?? null),
            accent: self::string($branding['accent'] ?? null) ?? self::DEFAULT_ACCENT,
            footer: self::string($branding['footer'] ?? null),
            hideZilfu: (bool) ($branding['hide_zilfu'] ?? false),
        );
    }

    /**
     * Get the logo's public URL, if there is one. The brand stores its path.
     */
    public function logoUrl(): ?string
    {
        return self::urlFor($this->logo);
    }

    /**
     * Get the public URL of a stored logo.
     */
    public static function urlFor(mixed $path): ?string
    {
        return is_string($path) && $path !== '' ? Storage::disk(config('filesystems.media'))->url($path) : null;
    }

    /**
     * @return array{name: string, logo: string|null, logo_url: string|null, accent: string, footer: string|null, hide_zilfu: bool}
     */
    public function toArray(): array
    {
        return [
            'name' => $this->name,
            'logo' => $this->logo,
            'logo_url' => $this->logoUrl(),
            'accent' => $this->accent,
            'footer' => $this->footer,
            'hide_zilfu' => $this->hideZilfu,
        ];
    }

    /**
     * A cleared form field sends an empty string, which must not replace the
     * fallback.
     */
    private static function string(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $trimmed = trim($value);

        return $trimmed === '' ? null : $trimmed;
    }
}
