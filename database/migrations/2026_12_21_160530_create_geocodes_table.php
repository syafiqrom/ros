<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('geocodes', function (Blueprint $table) {
            $table->id();
            $table->char('address_hash', 64)->unique();
            $table->text('address');
            $table->decimal('lat', 10, 7)->nullable(); // null = looked up, not found
            $table->decimal('lng', 10, 7)->nullable();
            $table->boolean('approximate')->default(false); // postcode-level match only
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('geocodes');
    }
};
