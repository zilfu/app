<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Lets a membership cover chosen spaces instead of the whole organization.
 */
return new class extends Migration
{
    public function up(): void
    {
        /**
         * The flag is needed next to the list. Without it, deleting the last
         * chosen space would empty the list, which would read as "every space".
         */
        Schema::table('organization_members', function (Blueprint $table) {
            $table->boolean('all_spaces')->default(true);
        });

        Schema::create('organization_member_spaces', function (Blueprint $table) {
            $table->foreignId('organization_member_id')->constrained('organization_members')->cascadeOnDelete();
            $table->foreignId('space_id')->constrained()->cascadeOnDelete();
            $table->primary(['organization_member_id', 'space_id']);
            $table->index('space_id');
        });

        // The chosen spaces, copied to the membership when the invitation is
        // accepted. Null means every space.
        Schema::table('organization_invitations', function (Blueprint $table) {
            $table->json('space_ids')->nullable();
        });
    }

    /**
     * Limited members are removed, because they would otherwise reach every
     * space.
     */
    public function down(): void
    {
        DB::table('organization_members')->where('all_spaces', false)->delete();
        DB::table('organization_invitations')->whereNotNull('space_ids')->delete();

        Schema::table('organization_invitations', fn (Blueprint $table) => $table->dropColumn('space_ids'));
        Schema::dropIfExists('organization_member_spaces');
        Schema::table('organization_members', fn (Blueprint $table) => $table->dropColumn('all_spaces'));
    }
};
