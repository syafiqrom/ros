<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property array<string, mixed>|null $value
 */
class Setting extends Model
{
    protected $fillable = ['section', 'value', 'updated_by'];

    protected function casts(): array
    {
        return [
            'value' => 'array',
        ];
    }

    /**
     * Used until someone saves the page for the first time.
     */
    public const DEFAULTS = [
        'batches' => [
            'morning' => ['name' => 'Morning', 'letter' => 'M', 'load_time' => '07:00', 'depart_time' => '08:00', 'latest_return' => '13:00'],
            'afternoon' => ['name' => 'Afternoon', 'letter' => 'A', 'load_time' => '13:30', 'depart_time' => '14:30', 'latest_return' => '19:00'],
        ],
        'general' => [
            'company_name' => 'StarCartage Sdn. Bhd.',
            'working_days' => [1, 2, 3, 4, 5, 6],
            'offline_after_min' => 10,
        ],
    ];

    public static function get(string $section): array
    {
        $saved = static::where('section', $section)->first()->value ?? [];

        return array_replace_recursive(self::DEFAULTS[$section] ?? [], $saved);
    }

    public static function set(string $section, array $value, ?int $userId = null): void
    {
        static::updateOrCreate(
            ['section' => $section],
            ['value' => $value, 'updated_by' => $userId],
        );
    }

    /** @return BelongsTo<User, $this> */
    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }
}
