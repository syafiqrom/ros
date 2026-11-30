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
        Schema::table('orders', function (Blueprint $table) {
            $table->dropIndex(['plan_board', 'position']);
            $table->dropColumn(['priority', 'plan_board', 'position']);
            $table->string('status')->default('unassigned')->after('volum');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn('status');

            $table->string('priority')->default('normal')->nullable()->after('volum');
            $table->string('plan_board')->nullable()->after('priority');
            $table->unsignedInteger('position')->default(0)->after('plan_board');
            $table->index(['plan_board', 'position']);
        });
    }
};
