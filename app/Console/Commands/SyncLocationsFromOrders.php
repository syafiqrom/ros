<?php

namespace App\Console\Commands;

use App\Models\Location;
use App\Models\Order;
use Illuminate\Console\Command;

class SyncLocationsFromOrders extends Command
{
    protected $signature = 'locations:sync-from-orders';

    protected $description = 'Create a location for every unique customer address in orders';

    public function handle(): int
    {
        $before = Location::count();

        Order::query()->orderBy('id')->chunk(200, function ($orders) {
            foreach ($orders as $order) {
                Location::findOrCreateForOrder($order);
            }
        });

        $this->info((Location::count() - $before).' locations created.');

        return self::SUCCESS;
    }
}
