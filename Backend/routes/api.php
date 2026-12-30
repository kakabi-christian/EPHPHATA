<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\AvailibilitiesController;
use App\Http\Controllers\Api\BrebisController;
use App\Http\Controllers\Api\Department_Member_Controller;
use App\Http\Controllers\Api\DepartmentController;
use App\Http\Controllers\Api\FeedbackController;
use App\Http\Controllers\Api\GoalController;
use App\Http\Controllers\Api\Goals_sunday_Service_Controller;
use App\Http\Controllers\Api\NotificationContoller;
use App\Http\Controllers\Api\RankingController;
use App\Http\Controllers\Api\Service_attendance_Controller;
use App\Http\Controllers\Api\Stats_Global_Controller;
use App\Http\Controllers\Api\StatsController;
use App\Http\Controllers\Api\Sunday_Service_Controller;
use App\Http\Controllers\Api\UtilisateurController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::prefix('auth')->group(function () {
    Route::post('/login', [AuthController::class, 'login'])->name('auth.login');

    Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])
        ->middleware('throttle:3,1,forgot')
        ->name('auth.forgot-password');

    Route::post('/verify-otp', [AuthController::class, 'verifyOtp'])
        ->middleware('throttle:10,1,verify')
        ->name('auth.verify-otp');

    Route::post('/reset-password', [AuthController::class, 'resetPassword'])
        ->middleware('throttle:10,1,reset')
        ->name('auth.reset-password');

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout'])->name('auth.logout');
        Route::post('/register', [AuthController::class, 'register'])->name('auth.register');
        Route::post('/change-password', [AuthController::class, 'changePassword'])->name('auth.change-password');
        Route::get('/profile', [AuthController::class, 'profile']);
    });
});

Route::middleware('auth:sanctum')->group(function () {
    // Export Excel / PDF des utilisateurs (admin) : avant apiResource
    Route::get('/utilisateurs/export/{format}', [AuthController::class, 'exporter'])
        ->whereIn('format', ['excel', 'pdf'])
        ->name('utilisateurs.export');

    // Gestion des utilisateurs : liste, détail, modification, suppression
    Route::apiResource('utilisateurs', UtilisateurController::class)
        ->except('store') // la création passe par /auth/register
        ->parameters(['utilisateurs' => 'utilisateur']);

    // Photo de profil (POST : PHP ne lit pas les fichiers envoyés en PUT)
    Route::post('/utilisateurs/{utilisateur}/photo', [UtilisateurController::class, 'uploadPhoto'])
        ->name('utilisateurs.photo');

    // Retrait de la photo de profil
    Route::delete('/utilisateurs/{utilisateur}/photo', [UtilisateurController::class, 'deletePhoto'])
        ->name('utilisateurs.photo.delete');

    // Départements de l'église (admin)
    Route::apiResource('departments', DepartmentController::class);

    // Membres des départements (admin) : routes fixes avant apiResource
    Route::get('/department-members/export/{format}', [Department_Member_Controller::class, 'exporter'])
        ->whereIn('format', ['excel', 'pdf'])
        ->name('department-members.export');

    Route::get('/departments/{department}/disponibles', [Department_Member_Controller::class, 'disponibles'])
        ->name('departments.disponibles');

    Route::post('/departments/{department}/affecter/{utilisateur}', [Department_Member_Controller::class, 'affecter'])
        ->name('departments.affecter');

    Route::apiResource('department-members', Department_Member_Controller::class);

    // Brebis du berger connecté (son tableau de bord)
    Route::get('/mes-brebis', [BrebisController::class, 'mesBrebis'])->name('brebis.mes');

    // Exports Excel / PDF : avant apiResource, sinon "export" serait pris pour un id
    Route::get('/mes-brebis/export/{format}', [BrebisController::class, 'exporterMesBrebis'])
        ->whereIn('format', ['excel', 'pdf'])
        ->name('brebis.mes.export');

    Route::get('/brebis/export/{format}', [BrebisController::class, 'exporter'])
        ->whereIn('format', ['excel', 'pdf'])
        ->name('brebis.export');

    // Gestion des brebis (la liste complète est réservée à l'admin)
    Route::apiResource('brebis', BrebisController::class)
        ->parameters(['brebis' => 'brebis']); // sinon Laravel peut écrire {brebi}

    Route::post('/brebis/{brebis}/whatsapp', [BrebisController::class, 'whatsapp'])
        ->name('brebis.whatsapp');

    // Gestion des cultes du dimanche
    Route::get('sunday-goals/bergers-count', [Goals_sunday_Service_Controller::class, 'bergersCount']);
    Route::apiResource('sunday-services', Sunday_Service_Controller::class)
        ->parameters(['sunday-services' => 'sunday_service']);

    Route::get('sunday-goals/mine', [Goals_sunday_Service_Controller::class, 'mine']);
    // Objectifs de présence par culte (admin)
    Route::prefix('sunday-goals/{goal_sunday_service}')->group(function () {
        // Présents par berger : GET /api/sunday-goals/{id}/details
        Route::get('/details', [Goals_sunday_Service_Controller::class, 'details'])
            ->name('sunday-goals.details');

        // PDF des présents : GET /api/sunday-goals/{id}/export/pdf
        Route::get('/export/pdf', [Goals_sunday_Service_Controller::class, 'exporterPresents'])
            ->name('sunday-goals.export');
    });

    Route::apiResource('sunday-goals', Goals_sunday_Service_Controller::class)
        ->parameters(['sunday-goals' => 'goal_sunday_service']); // même nom que dans le contrôleur

    // Effectif des cultes, compté à différentes heures (admin)
    Route::apiResource('service-attendances', Service_attendance_Controller::class)
        ->parameters(['service-attendances' => 'service_attendance']); // même nom que dans le contrôleur

    // Disponibilités des brebis du berger connecté
    Route::get('/mes-availabilities', [AvailibilitiesController::class, 'mesDisponibilites'])
        ->name('availabilities.mine');

    // Exports Excel / PDF des disponibilités : avant apiResource
    Route::get('/mes-availabilities/export/{format}', [AvailibilitiesController::class, 'exporterMesDisponibilites'])
        ->whereIn('format', ['excel', 'pdf'])
        ->name('availabilities.mine.export');

    Route::get('/availabilities/export/{format}', [AvailibilitiesController::class, 'exporter'])
        ->whereIn('format', ['excel', 'pdf'])
        ->name('availabilities.export');

    // Gestion des disponibilités (présences par culte)
    Route::apiResource('availabilities', AvailibilitiesController::class)
        ->parameters(['availabilities' => 'availabilitie']); // même nom que dans le contrôleur

    // Gestion des objectifs des bergers
    Route::patch('/goals/{goal}/verify', [GoalController::class, 'verify'])
        ->name('goals.verify');

    Route::apiResource('goals', GoalController::class);

    // Export PDF des avis : avant apiResource, sinon "export" serait pris pour un id
    Route::get('/feedbacks/export/pdf', [FeedbackController::class, 'exportPdf'])
        ->name('feedbacks.export.pdf');

    // Avis sur l'application (un seul par utilisateur)
    Route::apiResource('feedbacks', FeedbackController::class)
        ->parameters(['feedbacks' => 'feedback']);

    // Notifications : les routes fixes avant apiResource
    Route::get('/notifications/unread-count', [NotificationContoller::class, 'countUnread'])
        ->name('notifications.unread-count');

    Route::get('/notifications/counts', [NotificationContoller::class, 'counts'])
        ->name('notifications.counts');

    Route::patch('/notifications/read-all', [NotificationContoller::class, 'markAllAsRead'])
        ->name('notifications.read-all');

    Route::patch('/notifications/{notification}/read', [NotificationContoller::class, 'markAsRead'])
        ->name('notifications.read');

    Route::apiResource('notifications', NotificationContoller::class);

    // Classement des bergers (admin) : routes fixes avant apiResource
    Route::post('/rankings/notify', [RankingController::class, 'notifier'])
        ->name('rankings.notify');

    Route::post('/rankings/{ranking}/feliciter', [RankingController::class, 'feliciter'])
        ->name('rankings.feliciter');

    Route::post('/rankings/{ranking}/encourager', [RankingController::class, 'encourager'])
        ->name('rankings.encourager');

    Route::apiResource('rankings', RankingController::class);

    // Statistiques personnelles du berger connecté (lecture seule)
    Route::get('/stats', [StatsController::class, 'index'])->name('stats.index');
    Route::get('/stats/brebis', [StatsController::class, 'brebis'])->name('stats.brebis');

    // Statistiques globales de la plateforme (admin)
    Route::get('/stats-global', [Stats_Global_Controller::class, 'index'])->name('stats-global.index');
    Route::get('/stats-global/export/pdf', [Stats_Global_Controller::class, 'exporter'])->name('stats-global.export');
});
