<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('job_orders', function (Blueprint $table) {
            $table->dropColumn('unload_duration');
            $table->renameColumn('reason', 'other_reason');
            $table->foreignId('failed_reason_id')->nullable()->after('status')
                ->constrained()->restrictOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('job_orders', function (Blueprint $table) {
            $table->dropConstrainedForeignId('failed_reason_id');
            $table->renameColumn('other_reason', 'reason');
            $table->integer('unload_duration')->nullable();
        });
    }
};
