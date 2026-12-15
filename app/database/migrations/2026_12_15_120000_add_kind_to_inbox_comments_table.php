<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('inbox_comments', function (Blueprint $table) {
            // Direct messages share the inbox with comments: same statuses,
            // replies and conversation grouping. The kind tells them apart where
            // they differ (how a reply is sent, and what the thread hangs under).
            $table->string('kind', 16)->default('comment')->after('status');
        });
    }

    public function down(): void
    {
        Schema::table('inbox_comments', function (Blueprint $table) {
            $table->dropColumn('kind');
        });
    }
};
