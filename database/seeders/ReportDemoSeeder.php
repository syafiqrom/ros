<?php

namespace Database\Seeders;

use App\Models\FailedReason;
use App\Models\JobOrder;
use App\Models\Logsheet;
use App\Models\Order;
use App\Models\Setting;
use App\Models\Vehicle;
use Carbon\CarbonImmutable;
use Carbon\CarbonPeriod;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Fake finished jobs for trying out Reports. Demo only, NOT in DatabaseSeeder.
 *
 * Run:    php artisan db:seed --class=ReportDemoSeeder
 * Remove: php artisan tinker --execute "Database\Seeders\ReportDemoSeeder::clear()"
 */
class ReportDemoSeeder extends Seeder
{
    private const PREFIX = 'DEMO-';

    public function run(): void
    {
        fake()->seed(42);

        $vehicles = Vehicle::query()->orderBy('plate_number')->limit(8)->get();
        $reasonIds = FailedReason::query()->where('is_other', false)->pluck('id');
        $otherId = FailedReason::query()->where('is_other', true)->value('id');
        $loads = [100, 84, 72, 68, 66, 65, 55, 39];
        $workingDays = Setting::get('general')['working_days'];
        $zones = ['L01', 'L02', 'L03', 'L04', 'L05', 'L06'];

        $days = CarbonPeriod::create(
            CarbonImmutable::today()->subDays(30),
            CarbonImmutable::yesterday(),
        );

        DB::transaction(function () use ($vehicles, $reasonIds, $otherId, $loads, $workingDays, $zones, $days) {
            self::clear();

            foreach ($days as $day) {
                if (! in_array($day->dayOfWeekIso, $workingDays, true)) {
                    continue;
                }

                foreach ($vehicles as $index => $vehicle) {
                    // Each truck fails a little more than the one before, so the table has a spread.
                    $failRate = 3 + $index;

                    foreach (['morning' => 'M', 'afternoon' => 'A'] as $batch => $letter) {
                        $zone = fake()->randomElement($zones);
                        $isMorning = $batch === 'morning';

                        $logsheet = Logsheet::create([
                            'code' => self::PREFIX.$day->format('ymd').'-'.$letter.str_pad((string) ($index + 1), 2, '0', STR_PAD_LEFT),
                            'delivery_date' => $day->toDateString(),
                            'batch' => $batch,
                            'zone' => $zone,
                            'load_time' => $isMorning ? '07:30' : '13:00',
                            'depart_time' => $isMorning ? '08:00' : '13:30',
                            'status' => 'completed',
                            'completed_at' => $day->setTime($isMorning ? 13 : 18, 0),
                            'vehicle_id' => $vehicle->id,
                        ]);

                        $drops = fake()->numberBetween(8, 14);

                        // This trip's load: the truck's usual % give or take 15, split evenly over its drops
                        $load = ($loads[$index] ?? 60) + fake()->numberBetween(-15, 15);
                        $volumePerDrop = round($vehicle->capacity_cubic_meter * $load / 100 / $drops, 2);

                        foreach (range(1, $drops) as $drop) {
                            $vbeln = self::PREFIX.$logsheet->id.'-'.$drop;

                            $order = Order::create([
                                'vbeln' => $vbeln,
                                'pdate' => $day->toDateString(),
                                'name' => fake()->company(),
                                'tzone' => $zone,
                                'status' => 'assigned',
                                'row_hash' => sha1($vbeln),
                            ]);

                            $roll = fake()->numberBetween(1, 100);
                            $status = match (true) {
                                $roll <= 1 => 'cancelled',
                                $roll <= 1 + $failRate => 'failed',
                                default => 'delivered',
                            };

                            // About 1 in 5 failures uses "Others" with the driver's own text
                            $isOther = $status === 'failed' && $otherId && fake()->boolean(20);

                            JobOrder::create([
                                'order_id' => $order->id,
                                'logsheet_id' => $logsheet->id,
                                'vbeln' => $vbeln,
                                'volume' => $volumePerDrop,
                                'status' => $status,
                                'failed_reason_id' => match (true) {
                                    $isOther => $otherId,
                                    $status === 'failed' => $reasonIds->random(),
                                    default => null,
                                },
                                'other_reason' => $isOther
                                    ? fake()->randomElement(['Gate locked, guard not around', 'Customer asked to deliver tomorrow', 'Road closed for event', 'Wrong address on DO'])
                                    : null,
                            ]);
                        }
                    }
                }
            }
        });
    }

    public static function clear(): void
    {
        JobOrder::query()->where('vbeln', 'like', self::PREFIX.'%')->delete();
        Logsheet::query()->where('code', 'like', self::PREFIX.'%')->delete();
        Order::query()->where('vbeln', 'like', self::PREFIX.'%')->delete();
    }
}
