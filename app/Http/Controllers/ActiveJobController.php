<?php

namespace App\Http\Controllers;

use App\Models\Logsheet;
use Inertia\Inertia;
use Inertia\Response;

class ActiveJobController extends Controller
{
    public function index(): Response
    {
        $today = today();

        return Inertia::render('active-jobs/index', [
            'logsheets' => Logsheet::activeOn($today->toDateString()),
            'date' => $today->format('D, j M'),
        ]);
    }
}
