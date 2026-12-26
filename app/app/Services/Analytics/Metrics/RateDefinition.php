<?php

namespace App\Services\Analytics\Metrics;

/**
 * A derived percentage, stated as its two operands so the page can say what it
 * divides by.
 */
class RateDefinition
{
    /**
     * Stands for the set's interaction total, which is derived rather than
     * stored.
     */
    public const INTERACTIONS = 'interactions';

    public function __construct(
        public readonly string $key,
        public readonly string $label,
        public readonly string $definition,
        public readonly string $numeratorKey,
        public readonly string $denominatorKey,
    ) {}

    public function numeratorIsInteractions(): bool
    {
        return $this->numeratorKey === self::INTERACTIONS;
    }
}
