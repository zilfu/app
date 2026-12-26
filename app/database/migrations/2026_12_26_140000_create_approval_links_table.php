<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('approval_links', function (Blueprint $table) {
            $table->id();
            $table->foreignId('space_id')->constrained()->cascadeOnDelete();
            $table->foreignId('created_by')->constrained('users')->cascadeOnDelete();
            $table->string('token_hash', 64)->unique();
            // Encrypted with the app key, so the team can copy the link again.
            // Lookups go through token_hash.
            $table->text('token');
            $table->timestamp('revoked_at')->nullable();
            $table->timestamps();
        });

        // Someone who decides through the link has no user, only the name they
        // typed.
        Schema::table('post_reviews', function (Blueprint $table) {
            $table->string('decided_by_name')->nullable()->after('decided_by_user_id');
        });

        Schema::table('review_rounds', function (Blueprint $table) {
            $table->string('decided_by_name')->nullable()->after('decided_by_user_id');
        });

        Schema::table('review_comments', function (Blueprint $table) {
            $table->string('author_name')->nullable()->after('user_id');
        });
    }

    public function down(): void
    {
        Schema::table('review_comments', function (Blueprint $table) {
            $table->dropColumn('author_name');
        });

        Schema::table('review_rounds', function (Blueprint $table) {
            $table->dropColumn('decided_by_name');
        });

        Schema::table('post_reviews', function (Blueprint $table) {
            $table->dropColumn('decided_by_name');
        });

        Schema::dropIfExists('approval_links');
    }
};
