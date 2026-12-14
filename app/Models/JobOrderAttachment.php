<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class JobOrderAttachment extends Model
{
    protected $fillable = [
        'path',
        'original_filename',
        'mime_type',
        'size',
    ];

    /** @return BelongsTo<JobOrder, $this> */
    public function jobOrder(): BelongsTo
    {
        return $this->belongsTo(JobOrder::class);
    }

    /** @return BelongsTo<User, $this> */
    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    /** @return BelongsTo<Vehicle, $this> */
    public function uploaderVehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class, 'uploaded_by_vehicle_id');
    }
}
