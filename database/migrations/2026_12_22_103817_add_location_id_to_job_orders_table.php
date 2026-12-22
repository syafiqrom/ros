<?php

use App\Models\Location;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('job_orders', function (Blueprint $table) {
            $table->foreignId('location_id')->nullable()->after('order_id')
                ->constrained('locations')->nullOnDelete();
        });

        // Backfill existing jobs using the same fingerprint the import uses
        // (name + addr1 + addr2 + city, via location_aliases).
        DB::table('job_orders')->whereNull('location_id')->orderBy('id')
            ->chunkById(500, function ($jobs) {
                $orders = DB::table('orders')
                    ->whereIn('id', $jobs->pluck('order_id')->filter())
                    ->get(['id', 'name', 'addr1', 'addr2', 'city'])
                    ->keyBy('id');

                $hashes = $orders->map(fn ($o) => Location::hashAddress($o->name, $o->addr1, $o->addr2, $o->city));

                $locationIds = DB::table('location_aliases')
                    ->whereIn('address_hash', $hashes->values())
                    ->pluck('location_id', 'address_hash');

                foreach ($jobs as $job) {
                    $locationId = $locationIds[$hashes[$job->order_id] ?? ''] ?? null;

                    if ($locationId) {
                        DB::table('job_orders')->where('id', $job->id)->update(['location_id' => $locationId]);
                    }
                }
            });
    }

    public function down(): void
    {
        Schema::table('job_orders', function (Blueprint $table) {
            $table->dropConstrainedForeignId('location_id');
        });
    }
};
