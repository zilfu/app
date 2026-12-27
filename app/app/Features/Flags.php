<?php

namespace App\Features;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Laravel\Pennant\Feature;

/**
 * The feature flags an admin can give to one person or to everyone.
 */
class Flags
{
    /** @var list<class-string> */
    public const ALL = [
        AssistantChat::class,
    ];

    /**
     * @return class-string|null
     */
    public static function find(string $name): ?string
    {
        return collect(self::ALL)->first(fn (string $flag) => Feature::name($flag) === $name);
    }

    /**
     * @param  class-string  $flag
     */
    public static function forEveryone(string $flag): bool
    {
        return Feature::for(null)->active($flag);
    }

    /**
     * @param  class-string  $flag
     */
    public static function setForEveryone(string $flag, bool $on): void
    {
        $on ? Feature::for(null)->activate($flag) : Feature::for(null)->deactivate($flag);
    }

    /**
     * Determine if the flag was given to this person, whatever the switch says.
     *
     * @param  class-string  $flag
     */
    public static function forPerson(string $flag, User $user): bool
    {
        return (bool) Feature::getDriver()->get(Feature::name($flag), $user);
    }

    /**
     * @param  class-string  $flag
     */
    public static function setForPerson(string $flag, User $user, bool $on): void
    {
        $on ? Feature::for($user)->activate($flag) : Feature::for($user)->deactivate($flag);
    }

    /**
     * Count the people who were given the flag.
     *
     * Pennant can't count, so this reads its table and only works with the
     * database store.
     *
     * @param  string  $flag  a flag's class or its stored name
     */
    public static function peopleCount(string $flag): int
    {
        if (config('pennant.default') !== 'database') {
            return 0;
        }

        return DB::table(config('pennant.stores.database.table') ?? 'features')
            ->where('name', Feature::name($flag))
            // Every other row is a person.
            ->where('scope', '!=', Feature::serializeScope(null))
            ->where('value', 'true')
            ->count();
    }

    /**
     * Get the flags for the backoffice list.
     *
     * @return list<array{name: string, label: string, description: string, everyone: bool, people: int}>
     */
    public static function overview(): array
    {
        return array_map(fn (string $flag): array => [
            'name' => Feature::name($flag),
            'label' => $flag::LABEL,
            'description' => $flag::DESCRIPTION,
            'everyone' => self::forEveryone($flag),
            'people' => self::peopleCount($flag),
        ], self::ALL);
    }

    /**
     * Get the flags for one person's backoffice page.
     *
     * @return list<array{name: string, label: string, description: string, everyone: bool, enabled: bool}>
     */
    public static function forUser(User $user): array
    {
        return array_map(fn (string $flag): array => [
            'name' => Feature::name($flag),
            'label' => $flag::LABEL,
            'description' => $flag::DESCRIPTION,
            'everyone' => self::forEveryone($flag),
            'enabled' => self::forPerson($flag, $user),
        ], self::ALL);
    }
}
