<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        User::factory()->create([
            'name' => 'Test User',
            'email' => 'test@example.com',
            // Skip the product tour locally. The dev menu (⌘K) can show it
            // again.
            'metadata' => ['tour_seen_at' => now()->toISOString()],
        ]);
    }
}
