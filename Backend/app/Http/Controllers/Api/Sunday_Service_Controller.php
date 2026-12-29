<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Sunday_Service_Request;
use App\Models\Sunday_service;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class Sunday_Service_Controller extends Controller
{
    /**
     * Liste paginée et filtrée des cultes du dimanche.
     */
    public function index(Request $request): JsonResponse
    {
        $this->marquerCultesPassesTermines();

        $filtres = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', Rule::in(['scheduled', 'cancelled', 'completed'])],
            'period' => ['nullable', Rule::in(['upcoming', 'past'])],
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d'],
            'is_auto_generated' => ['nullable', 'boolean'],
            'sort' => ['nullable', Rule::in(['asc', 'desc'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = Sunday_service::query();

        if (! empty($filtres['search'])) {
            $terme = '%' . addcslashes($filtres['search'], '%_\\') . '%';
            $query->where(fn ($q) => $q
                ->where('location', 'like', $terme)
                ->orWhere('notes', 'like', $terme));
        }

        if (! empty($filtres['status'])) {
            $query->where('status', $filtres['status']);
        }

        if (! empty($filtres['period'])) {
            $operateur = $filtres['period'] === 'upcoming' ? '>=' : '<';
            $query->whereDate('service_date', $operateur, today());
        }

        if (! empty($filtres['from'])) {
            $query->whereDate('service_date', '>=', $filtres['from']);
        }

        if (! empty($filtres['to'])) {
            $query->whereDate('service_date', '<=', $filtres['to']);
        }

        if (isset($filtres['is_auto_generated'])) {
            $query->where('is_auto_generated', (bool) $filtres['is_auto_generated']);
        }

        return response()->json(
            $query->orderBy('service_date', $filtres['sort'] ?? 'desc')
                ->paginate((int) ($filtres['per_page'] ?? 10))
                ->withQueryString()
        );
    }

    /**
     * Création d'un culte.
     */
    public function store(Sunday_Service_Request $request): JsonResponse
    {
        $service = Sunday_service::create($this->donnees($request));

        return response()->json([
            'message' => 'Culte créé avec succès.',
            'data' => $service->refresh(), // avec les valeurs par défaut de la table
        ], 201);
    }

    /**
     * Détail d'un culte.
     */
    public function show(Sunday_service $sunday_service): JsonResponse
    {
        if ($sunday_service->status === 'scheduled' && $sunday_service->service_date?->lt(today())) {
            $sunday_service->update(['status' => 'completed']);
        }

        return response()->json(['data' => $sunday_service]);
    }

    /**
     * Modification d'un culte.
     */
    public function update(Sunday_Service_Request $request, Sunday_service $sunday_service): JsonResponse
    {
        $sunday_service->update($this->donnees($request));
        $this->marquerCultesPassesTermines();

        return response()->json([
            'message' => 'Culte mis à jour avec succès.',
            'data' => $sunday_service->refresh(),
        ]);
    }

    /**
     * Suppression d'un culte (administrateur uniquement).
     */
    public function destroy(Request $request, Sunday_service $sunday_service): JsonResponse
    {
        abort_unless($request->user()->isAdmin(), 403, 'Accès réservé à l\'administrateur.');

        $sunday_service->delete();

        return response()->json(['message' => 'Culte supprimé avec succès.']);
    }

    /**
     * Passe automatiquement en "completed" les cultes "scheduled" dont la date est passée.
     */
    private function marquerCultesPassesTermines(): void
    {
        Sunday_service::query()
            ->where('status', 'scheduled')
            ->whereDate('service_date', '<', today())
            ->update(['status' => 'completed']);
    }

    /**
     * Données validées, avec l'heure au même format que la base (HH:MM:SS).
     */
    private function donnees(Sunday_Service_Request $request): array
    {
        $donnees = $request->validated();

        if (! empty($donnees['start_time']) && strlen($donnees['start_time']) === 5) {
            $donnees['start_time'] .= ':00';
        }

        return $donnees;
    }
}