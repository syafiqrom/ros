<?php

namespace App\Http\Controllers;

use App\Models\JobOrder;
use App\Models\JobOrderAttachment;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class JobOrderAttachmentController extends Controller
{
    public function show(JobOrder $joborder, JobOrderAttachment $attachment): StreamedResponse
    {
        return Storage::response($attachment->path, $attachment->original_filename);
    }
}
