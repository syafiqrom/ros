<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private array $columns = [
        'wadat', 'ptime', 'soldto', 'sname', 'pernr', 'lgort', 'werks',
        'vstel', 'vkbur', 'spart', 'posnr', 'matnr', 'desc', 'lfimg',
    ];

    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            foreach ($this->columns as $column) {
                $table->string($column)->nullable();
            }
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn($this->columns);
        });
    }
};
