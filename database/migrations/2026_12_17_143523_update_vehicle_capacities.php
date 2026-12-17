<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Estimated m³ capacity per truck (same as VehicleSeeder), at least 20.
     */
    private const CAPACITIES = [
        'VX8380' => 29,
        'AGG2515' => 23,
        'VBY8380' => 23,
        'BNU8380' => 22,
        'WA8370F' => 22,
        'RV8380' => 21,
        'NDE8380' => 21,
    ];

    public function up(): void
    {
        DB::table('vehicles')->update(['capacity_cubic_meter' => 20]);

        foreach (self::CAPACITIES as $plate => $capacity) {
            DB::table('vehicles')
                ->where('plate_number', $plate)
                ->update(['capacity_cubic_meter' => $capacity]);
        }
    }

    public function down(): void
    {
        DB::table('vehicles')->update(['capacity_cubic_meter' => 15]);
    }
};
