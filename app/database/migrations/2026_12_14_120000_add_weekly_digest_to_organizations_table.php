<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('organizations', function (Blueprint $table) {
            $table->boolean('weekly_digest_enabled')->default(true);
            // The local Saturday the last digest covered, so a retried or
            // late run never sends the same week twice.
            $table->date('weekly_digest_sent_for')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('organizations', function (Blueprint $table) {
            $table->dropColumn(['weekly_digest_enabled', 'weekly_digest_sent_for']);
        });
    }
};
