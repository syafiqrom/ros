<?php

use App\Http\Controllers\BatchSettingController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DriverAppSettingController;
use App\Http\Controllers\FacilityController;
use App\Http\Controllers\GeneralSettingController;
use App\Http\Controllers\JobOrderAttachmentController;
use App\Http\Controllers\JobOrderController;
use App\Http\Controllers\LocationController;
use App\Http\Controllers\LogsheetController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\VehicleController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');
    Route::resource('users', UserController::class)->middleware('can:manage-users');
    Route::resource('vehicles', VehicleController::class);

    Route::get('locations', [LocationController::class, 'index'])->name('locations.index');
    Route::get('locations/{location}/edit', [LocationController::class, 'edit'])->name('locations.edit');
    Route::put('locations/{location}', [LocationController::class, 'update'])->name('locations.update');

    Route::get('orders', [OrderController::class, 'index'])->name('orders.index');
    Route::post('orders', [OrderController::class, 'store'])->name('orders.store');
    Route::get('orders/map', [OrderController::class, 'map'])->name('orders.map');

    Route::get('orders/import', [OrderController::class, 'import'])->name('orders.import');
    Route::get('orders/import/template', [OrderController::class, 'template'])->name('orders.import.template');
    Route::post('orders/import/preview', [OrderController::class, 'preview'])->name('orders.import.preview');
    Route::get('orders/import/{id}/status', [OrderController::class, 'importStatus']);
    Route::get('orders/import/{token}/skipped', [OrderController::class, 'skipped']);

    Route::get('logsheets', [LogsheetController::class, 'index'])->name('logsheets.index');
    Route::get('logsheets/create', [LogsheetController::class, 'create'])->name('logsheets.create');
    Route::get('logsheets/example', [LogsheetController::class, 'example'])->name('logsheets.example');
    Route::post('logsheets', [LogsheetController::class, 'store'])->name('logsheets.store');
    Route::get('logsheets/{logsheet}/edit', [LogsheetController::class, 'edit'])->name('logsheets.edit');
    Route::put('logsheets/{logsheet}', [LogsheetController::class, 'update'])->name('logsheets.update');
    Route::get('logsheets/{logsheet}', [LogsheetController::class, 'show'])->name('logsheets.show');
    Route::get('logsheets/{logsheet}/assign', [LogsheetController::class, 'assign'])->name('logsheets.assign');
    Route::post('logsheets/{logsheet}/joborders', [JobOrderController::class, 'store'])->name('logsheets.joborders.store');
    Route::get('joborders', [JobOrderController::class, 'index'])->name('joborders.index');
    Route::get('joborders/create', [JobOrderController::class, 'create'])->name('joborders.create');
    Route::get('joborders/{joborder}', [JobOrderController::class, 'show'])->name('joborders.show');

    Route::post('joborders/{joborder}/attachments', [JobOrderAttachmentController::class, 'store'])
        ->name('joborders.attachments.store');
    Route::get('joborders/{joborder}/attachments/{attachment}', [JobOrderAttachmentController::class, 'show'])
        ->name('joborders.attachments.show')
        ->scopeBindings();
    Route::delete('joborders/{joborder}/attachments/{attachment}', [JobOrderAttachmentController::class, 'destroy'])
        ->name('joborders.attachments.destroy')
        ->scopeBindings();

    Route::middleware('can:manage-settings')
        ->prefix('settings')
        ->name('settings.')
        ->group(function () {
            Route::resource('facilities', FacilityController::class)->except('show');
            Route::patch('facilities/{facility}/default', [FacilityController::class, 'makeDefault'])
                ->name('facilities.default');
            Route::get('batches', [BatchSettingController::class, 'edit'])->name('batches.edit');
            Route::put('batches', [BatchSettingController::class, 'update'])->name('batches.update');
            Route::get('driver-app', [DriverAppSettingController::class, 'edit'])->name('driver-app.edit');
            Route::put('driver-app', [DriverAppSettingController::class, 'update'])->name('driver-app.update');
            Route::put('driver-app/password', [DriverAppSettingController::class, 'updatePassword'])->name('driver-app.password');
            Route::get('general', [GeneralSettingController::class, 'edit'])->name('general.edit');
            Route::put('general', [GeneralSettingController::class, 'update'])->name('general.update');
        });

    Route::middleware('can:view-reports')
        ->prefix('reports')
        ->name('reports.')
        ->group(function () {
            Route::redirect('/', '/reports/delivery-performance')->name('index');
            Route::get('delivery-performance', [ReportController::class, 'deliveryPerformance'])->name('delivery-performance');
            Route::get('delivery-performance/export', [ReportController::class, 'deliveryPerformanceExport'])->name('delivery-performance-export');
            Route::get('failed-deliveries', [ReportController::class, 'failedDeliveries'])->name('failed-deliveries');
            Route::get('failed-deliveries/export', [ReportController::class, 'failedDeliveriesExport'])->name('failed-deliveries-export');
            Route::get('truck-utilisation', [ReportController::class, 'truckUtilisation'])->name('truck-utilisation');
            Route::get('truck-utilisation/export', [ReportController::class, 'truckUtilisationExport'])->name('truck-utilisation-export');
            Route::get('logsheet-history', [ReportController::class, 'logsheetHistory'])->name('logsheet-history');
        });
});

require __DIR__.'/settings.php';
