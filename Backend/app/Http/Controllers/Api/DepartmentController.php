<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\DepartmentRequest;
use App\Models\Department;
use App\Models\Notification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class DepartmentController extends Controller
{
    private const RESPONSABLE = 'responsable:id,nom,prenom,email,numero,photo';

    /**
     * Liste paginée avec recherche. GET /api/departments
     */
    public function index(Request $request): JsonResponse
    {
        $this->verifierAdmin($request);

        $filtres = $request->validate([
            'search'         => ['nullable', 'string', 'max:100'],
            'responsable_id' => ['nullable', 'integer'],
            'per_page'       => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $departments = Department::with(self::RESPONSABLE)
            ->when($filtres['responsable_id'] ?? null, fn ($q, $id) => $q->where('responsable_id', $id))
            ->when($filtres['search'] ?? null, function ($q, $recherche) {
                $like = '%' . addcslashes($recherche, '%_\\') . '%';

                $q->where(fn ($w) => $w
                    ->where('nom', 'like', $like)
                    ->orWhere('intitule', 'like', $like)
                    ->orWhereHas('responsable', fn ($u) => $u->where('nom', 'like', $like)->orWhere('prenom', 'like', $like)));
            })
            ->orderBy('nom')
            ->orderBy('id')
            ->paginate($filtres['per_page'] ?? 5)
            ->withQueryString();

        return response()->json($departments);
    }

    /**
     * Création. POST /api/departments
     */
    public function store(DepartmentRequest $request): JsonResponse
    {
        $department = Department::create($request->validated());

        $this->notifierResponsable($department, $request);

        return response()->json([
            'message' => 'Département créé.',
            'data' => $department->load(self::RESPONSABLE),
        ], 201);
    }

    /**
     * Détail. GET /api/departments/{id}
     */
    public function show(Request $request, Department $department): JsonResponse
    {
        $this->verifierAdmin($request);

        return response()->json(['data' => $department->load(self::RESPONSABLE)]);
    }

    /**
     * Modification. PUT /api/departments/{id}
     */
    public function update(DepartmentRequest $request, Department $department): JsonResponse
    {
        $department->update($request->validated());

        // Notifie uniquement si le responsable a changé
        if ($department->wasChanged('responsable_id')) {
            $this->notifierResponsable($department, $request);
        }

        return response()->json([
            'message' => 'Département mis à jour.',
            'data' => $department->load(self::RESPONSABLE),
        ]);
    }

    /**
     * Suppression. DELETE /api/departments/{id}
     */
    public function destroy(Request $request, Department $department): JsonResponse
    {
        $this->verifierAdmin($request);

        $department->delete();

        return response()->json(['message' => 'Département supprimé.']);
    }

    // Informe le responsable désigné (un échec ne bloque pas l'enregistrement)
    private function notifierResponsable(Department $department, Request $request): void
    {
        $responsable = $department->responsable()->first();

        if (! $responsable) {
            return;
        }

        try {
            Notification::create([
                'utilisateur_id' => $responsable->id,
                'created_by'     => $request->user()->id,
                'type'           => 'system',
                'title'          => 'Vous êtes responsable d\'un département',
                'message'        => "Bonjour {$responsable->prenom}, vous êtes désormais responsable du département « {$department->nom} ». "
                    . 'Merci pour votre engagement, nous comptons sur vous !',
                'is_broadcast'   => false,
                'is_read'        => false,
            ]);
        } catch (\Throwable $e) {
            Log::warning('[DepartmentController] Échec de la notification', [
                'department_id' => $department->id,
                'error' => $e->getMessage(),
            ]);
        }
    }

    private function verifierAdmin(Request $request): void
    {
        abort_unless($request->user()?->isAdmin(), 403, 'Accès réservé à l\'administrateur.');
    }
}