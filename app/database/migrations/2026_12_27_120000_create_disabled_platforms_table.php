<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Only the platforms that are off, so every other one, and any new one,
        // is on.
        Schema::create('disabled_platforms', function (Blueprint $table) {
            $table->string('social')->primary();
            $table->timestamp('created_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('disabled_platforms');
    }
};
