<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * PostgreSQL doesn't index foreign keys by itself, so finding the media of
     * a post, or a file by its path, read the whole table.
     */
    public function up(): void
    {
        Schema::table('media', function (Blueprint $table) {
            $table->index('path');
            $table->index('post_id');
        });
    }

    public function down(): void
    {
        Schema::table('media', function (Blueprint $table) {
            $table->dropIndex(['path']);
            $table->dropIndex(['post_id']);
        });
    }
};
