<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class Webhook extends Model
{
    /** @use HasFactory<\Database\Factories\WebhookFactory> */
    use HasFactory;

    public const SECRET_LENGTH = 32;

    protected $fillable = [
        'url',
        'secret',
        'events',
        'is_active',
    ];

    protected $hidden = [
        'secret',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'events' => 'array',
            'is_active' => 'boolean',
        ];
    }

    /**
     * Create a signing secret.
     *
     * It is stored as plain text, because every delivery is signed with it.
     */
    public static function freshSecret(): string
    {
        return Str::random(self::SECRET_LENGTH);
    }

    public function space(): BelongsTo
    {
        return $this->belongsTo(Space::class);
    }
}
