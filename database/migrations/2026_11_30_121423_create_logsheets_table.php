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
        Schema::create('logsheets', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->date('delivery_date');
            $table->string('batch');
            $table->string('zone');
            $table->time('load_time')->nullable();
            $table->time('depart_time')->nullable();
            $table->string('status')->default('draft');
            $table->timestamp('completed_at')->nullable();
            $table->string('notes')->nullable();
            $table->foreignId('vehicle_id')->constrained('vehicles')->cascadeOnDelete();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('logsheets');
    }
};
