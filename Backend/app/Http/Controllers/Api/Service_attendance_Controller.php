<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Service_attendance_Request;
use App\Models\Service_attendance;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class Service_attendance_Controller extends Controller
{
    /**
     * Liste paginée avec filtres, recherche et tri.
     * GET /api/service-attendances
     */
       /**
     * Liste paginée avec filtres, recherche et tri.
     * GET /api/service-attendances
     */
    public function index(Request $request): JsonResponse
    {
        $this->verifierAdmin($request);

        $filtres = $request->validate([
            'sunday_service_id' => ['nullable', 'integer'],
            'status'            => ['nullable', Rule::in(['scheduled', 'cancelled', 'completed'])],
            'from'              => ['nullable', 'date'],
            'to'                => ['nullable', 'date', 'after_or_equal:from'],
            'time_from'         => ['nullable', 'date_format:H:i'],
            'time_to'           => ['nullable', 'date_format:H:i'],
            'min_count'         => ['nullable', 'integer', 'min:0'],
            'max_count'         => ['nullable', 'integer', 'min:0'],
            'search'            => ['nullable', 'string', 'max:100'],
            'sort'              => ['nullable', Rule::in(['service_date', 'counted_at', 'present_count', 'created_at'])],
            'direction'         => ['nullable', Rule::in(['asc', 'desc'])],
            'per_page'          => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $requete = Service_attendance::query()
            ->when($filtres['sunday_service_id'] ?? null, fn ($q, $id) => $q->where('sunday_service_id', $id))
            ->when($filtres['status'] ?? null, fn ($q, $v) => $q->whereHas('sundayService', fn ($s) => $s->where('status', $v)))
            ->when($filtres['from'] ?? null, fn ($q, $v) => $q->whereHas('sundayService', fn ($s) => $s->whereDate('service_date', '>=', $v)))
            ->when($filtres['to'] ?? null, fn ($q, $v) => $q->whereHas('sundayService', fn ($s) => $s->whereDate('service_date', '<=', $v)))
            ->when($filtres['time_from'] ?? null, fn ($q, $v) => $q->whereTime('counted_at', '>=', $v))
            ->when($filtres['time_to'] ?? null, fn ($q, $v) => $q->whereTime('counted_at', '<=', $v))
            // isset : la valeur 0 doit aussi filtrer
            ->when(isset($filtres['min_count']), fn ($q) => $q->where('present_count', '>=', $filtres['min_count']))
            ->when(isset($filtres['max_count']), fn ($q) => $q->where('present_count', '<=', $filtres['max_count']))
            ->when($filtres['search'] ?? null, function ($q, $recherche) {
                $like = '%' . addcslashes($recherche, '%_\\') . '%';

                $q->where(fn ($w) => $w
                    ->where('notes', 'like', $like)
                    ->orWhereHas('sundayService', fn ($s) => $s->where('location', 'like', $like))
                    ->orWhereHas('auteur', fn ($u) => $u->where('nom', 'like', $like)->orWhere('prenom', 'like', $like)));
            });

        // Résumé de tout le résultat filtré (pas seulement de la page)
        // L'effectif d'un culte = son comptage le plus élevé : on n'additionne pas les heures
        $pics = (clone $requete)->toBase()
            ->selectRaw('sunday_service_id, MAX(present_count) as pic, COUNT(*) as comptages')
            ->groupBy('sunday_service_id')
            ->get();

        $resume = [
            'comptages'   => (int) $pics->sum('comptages'),
            'cultes'      => $pics->count(),
            'record'      => (int) ($pics->max('pic') ?? 0),
            'moyenne_pic' => (int) round((float) ($pics->avg('pic') ?? 0)),
        ];

        $tri = $filtres['sort'] ?? 'service_date';
        $sens = $filtres['direction'] ?? 'desc';

        $page = $requete
            ->with($this->relations())
            ->when(
                $tri === 'service_date',
                fn ($q) => $q
                    ->orderBy($this->dateDuCulte(), $sens)
                    ->orderBy('counted_at'), // dans un culte : du matin au soir
                fn ($q) => $q->orderBy($tri, $sens)
            )
            ->orderBy('id')
            ->paginate($filtres['per_page'] ?? 5) // 5 éléments par page
            ->withQueryString();

        return response()->json($page->toArray() + ['resume' => $resume]);
    }

    /**
     * Nouveau comptage. POST /api/service-attendances
     */
    public function store(Service_attendance_Request $request): JsonResponse
    {
        $comptage = Service_attendance::create(
            $request->validated() + ['recorded_by' => $request->user()->id]
        );

        return response()->json([
            'message' => 'Effectif enregistré.',
            'data' => $comptage->load($this->relations()),
        ], 201);
    }

    /**
     * Détail. GET /api/service-attendances/{id}
     */
    public function show(Request $request, Service_attendance $service_attendance): JsonResponse
    {
        $this->verifierAdmin($request);

        return response()->json(['data' => $service_attendance->load($this->relations())]);
    }

    /**
     * Correction. PUT /api/service-attendances/{id}
     */
    public function update(Service_attendance_Request $request, Service_attendance $service_attendance): JsonResponse
    {
        // recorded_by : la dernière personne qui a saisi le chiffre
        $service_attendance->update(
            $request->validated() + ['recorded_by' => $request->user()->id]
        );

        return response()->json([
            'message' => 'Effectif mis à jour.',
            'data' => $service_attendance->load($this->relations()),
        ]);
    }

    /**
     * Suppression. DELETE /api/service-attendances/{id}
     */
    public function destroy(Request $request, Service_attendance $service_attendance): JsonResponse
    {
        $this->verifierAdmin($request);

        $service_attendance->delete();

        return response()->json(['message' => 'Effectif supprimé.']);
    }

    // Le culte (avec son pic et son nombre de comptages) et l'auteur
    private function relations(): array
    {
        return [
            'sundayService' => fn ($q) => $q
                ->select(['id', 'service_date', 'start_time', 'location', 'status'])
                ->withCount('attendances')
                ->withMax('attendances', 'present_count'),
            'auteur:id,nom,prenom',
        ];
    }

    // Sous-requête pour trier par date du culte
    private function dateDuCulte()
    {
        return \App\Models\Sunday_service::select('service_date')
            ->whereColumn('sunday_services.id', 'service_attendances.sunday_service_id');
    }

    private function verifierAdmin(Request $request): void
    {
        abort_unless($request->user()?->isAdmin(), 403, 'Accès réservé à l\'administrateur.');
    }
}