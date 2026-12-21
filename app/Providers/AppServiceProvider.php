<?php

namespace App\Providers;

use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();

        // admin n planner can add jobs to logsheets (and cancel orders later)
        // add 'driver' handling here when driver app login exists
        Gate::define('manage-deliveries', function (User $user): bool {
            return in_array($user->role, ['manager', 'planner'], true);
        });

        // only manager can manage users
        Gate::define('manage-users', function (User $user): bool {
            return $user->role === 'manager';
        });

        Gate::define('manage-settings', function (User $user): bool {
            return $user->role === 'manager';
        });

        Gate::define('view-reports', function (User $user): bool {
            return $user->role === 'manager';
        });
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
