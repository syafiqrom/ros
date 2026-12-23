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
 * Demo jobs for Reports and the Dashboard, using real imported Daikin DOs
 * (customer names, zones, volumes). The last 30 days plus today: today's
 * afternoon trucks are still out. Demo only, NOT in DatabaseSeeder.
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
        $reasonIds = FailedReason::query()->where('is_active', true)->where('is_other', false)->pluck('id');
        $otherId = FailedReason::query()->where('is_other', true)->value('id');
        $loads = [100, 84, 72, 68, 66, 65, 55, 39];
        $workingDays = Setting::get('general')['working_days'];
        // Real Daikin DOs (one row per DO, lines added up), grouped by zone.
        // Skips 0 m³ and very big DOs, demo DOs and test orders (999…).
        $templates = DB::table('orders')
            ->where('vbeln', 'not like', self::PREFIX.'%')
            ->where('vbeln', 'not like', '999%')
            ->whereNotNull('tzone')
            ->selectRaw('vbeln, MAX(name) AS name, MAX(tzone) AS tzone, SUM(volum) AS volume')
            ->groupBy('vbeln')
            ->havingRaw('SUM(volum) > 0 AND SUM(volum) <= 8')
            ->get()
            // skip placeholder names like "SEL ." or "SITE" so the demo looks clean
            ->filter(fn ($do) => strlen(trim($do->name)) >= 8)
            ->groupBy('tzone');

        // only zones with enough real DOs to fill a truck
        $zones = $templates->filter(fn ($dos) => $dos->count() >= 6)->keys()->all();

        $days = CarbonPeriod::create(
            CarbonImmutable::today()->subDays(30),
            CarbonImmutable::today(),
        );

        DB::transaction(function () use ($vehicles, $reasonIds, $otherId, $loads, $workingDays, $zones, $days, $templates) {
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
                        $isLive = $day->isToday() && ! $isMorning; // today's afternoon trucks are still out

                        $logsheet = Logsheet::create([
                            'code' => self::PREFIX.$day->format('ymd').'-'.$letter.str_pad((string) ($index + 1), 2, '0', STR_PAD_LEFT),
                            'delivery_date' => $day->toDateString(),
                            'batch' => $batch,
                            'zone' => $zone,
                            'load_time' => $isMorning ? '07:30' : '13:00',
                            'depart_time' => $isMorning ? '08:00' : '13:30',
                            'status' => $isLive ? 'ongoing' : 'completed',
                            'completed_at' => $isLive ? null : $day->setTime($isMorning ? 13 : 18, 0),
                            'vehicle_id' => $vehicle->id,
                        ]);

                        // Real DOs from this zone, no repeats, until the truck reaches this trip's load (6 to 16 drops)
                        $target = $vehicle->capacity_cubic_meter * (($loads[$index] ?? 60) + fake()->numberBetween(-15, 15)) / 100;
                        $picked = collect();

                        foreach ($templates[$zone]->shuffle() as $template) {
                            if ($picked->count() >= 16 || ($picked->count() >= 6 && $picked->sum('volume') >= $target)) {
                                break;
                            }

                            $picked->push($template);
                        }

                        // A running truck has done about half its drops; the next one is in progress
                        $doneCount = $isLive ? intdiv($picked->count(), 2) : $picked->count();

                        foreach ($picked->values() as $i => $template) {
                            $vbeln = self::PREFIX.$logsheet->id.'-'.($i + 1);

                            $order = Order::create([
                                'vbeln' => $vbeln,
                                'pdate' => $day->toDateString(),
                                'name' => $template->name,
                                'tzone' => $zone,
                                'volum' => $template->volume,
                                'status' => 'assigned',
                                'row_hash' => sha1($vbeln),
                            ]);

                            $roll = fake()->numberBetween(1, 100);
                            $status = match (true) {
                                $i >= $doneCount => 'pending',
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
                                'volume' => $template->volume,
                                // the drop right after the finished ones is "current" on the dashboard
                                'start_time' => $isLive && $i === $doneCount ? now()->format('H:i:s') : null,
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
