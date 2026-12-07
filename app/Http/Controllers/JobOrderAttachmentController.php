<?php

namespace App\Http\Controllers;

use App\Models\JobOrder;
use App\Models\JobOrderAttachment;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class JobOrderAttachmentController extends Controller
{
    public function store(Request $request, JobOrder $joborder): RedirectResponse
    {
        Gate::authorize('manage-deliveries');

        $request->validate([
            'files' => ['required', 'array', 'max:10'],
            'files.*' => ['file', 'mimes:jpg,jpeg,png,webp,pdf', 'max:10240'],
        ]);

        foreach ($request->file('files') as $file) {
            $attachment = $joborder->attachments()->make([
                'path' => $file->store("proofs/{$joborder->id}"),
                'original_filename' => $file->getClientOriginalName(),
                'mime_type' => $file->getMimeType(),
                'size' => $file->getSize(),
            ]);
            $attachment->uploaded_by = $request->user()->id;
            $attachment->save();
        }

        $this->toast('success', 'Proof of delivery uploaded.');

        return back();
    }

    public function show(JobOrder $joborder, JobOrderAttachment $attachment): StreamedResponse
    {
        return Storage::response($attachment->path, $attachment->original_filename);
    }

    public function destroy(JobOrder $joborder, JobOrderAttachment $attachment): RedirectResponse
    {
        Gate::authorize('manage-deliveries');

        Storage::delete($attachment->path);
        $attachment->delete();

        $this->toast('success', 'Proof of delivery removed.');

        return back();
    }
}
