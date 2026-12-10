<?php

namespace Database\Seeders;

use App\Models\FailedReason;
use Illuminate\Database\Seeder;

class FailedReasonSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $reasons = [
            ['label' => 'Customer premises closed'],
            ['label' => 'Customer not available'],
            ['label' => 'Wrong or incomplete address'],
            ['label' => 'Others (type reason)', 'is_other' => true],
        ];

        foreach ($reasons as $reason) {
            FailedReason::firstOrCreate(['label' => $reason['label']], $reason);
        }
    }
}
