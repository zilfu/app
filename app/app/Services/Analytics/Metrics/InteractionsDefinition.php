<?php

namespace App\Services\Analytics\Metrics;

/**
 * Describes how a platform's total interaction count is calculated.
 *
 * A platform's own total is preferred, so the figure agrees with the native
 * app. The others are summed from named components.
 */
class InteractionsDefinition
{
    /**
     * @param  list<string>  $components
     * @param  list<string>  $fallbackKeys
     */
    private function __construct(
        public readonly string $label,
        public readonly string $definition,
        public readonly ?string $nativeKey,
        public readonly array $components,
        public readonly array $fallbackKeys = [],
    ) {}

    /**
     * The platform reports its own interaction total under one key.
     *
     * The fallback components are summed when a post carries no total, which
     * Instagram omits for some media types.
     *
     * @param  list<string>  $fallbackKeys
     */
    public static function native(string $key, string $label, string $definition, array $fallbackKeys = []): self
    {
        return new self($label, $definition, $key, [$key], $fallbackKeys);
    }

    /**
     * There is no native total, so sum these component keys.
     *
     * @param  list<string>  $keys
     */
    public static function components(array $keys, string $label, string $definition): self
    {
        return new self($label, $definition, null, $keys);
    }

    public function isNative(): bool
    {
        return $this->nativeKey !== null;
    }

    /**
     * The declared source, which a given range may not have used: posts without
     * a native total are summed from their parts.
     */
    public function source(): string
    {
        return $this->isNative() ? 'native' : 'summed';
    }
}
