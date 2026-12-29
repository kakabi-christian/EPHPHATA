<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Department_Member_Request;
use App\Models\Department;
use App\Models\Department_Member;
use App\Models\Notification;
use App\Models\Utilisateur;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;
use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithCustomValueBinder;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\DefaultValueBinder;
use Maatwebsite\Excel\Facades\Excel;
use PhpOffice\PhpSpreadsheet\Cell\Cell;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use Symfony\Component\HttpFoundation\Response;

class Department_Member_Controller extends Controller
{
    private const RELATIONS = ['department:id,nom', 'utilisateur:id,nom,prenom,photo,role,status'];

    /**
     * Liste paginée. GET /api/department-members?department_id=&search=&type=
     */
    public function index(Request $request): JsonResponse
    {
        $this->verifierAdmin($request);
        $filtres = $this->filtres($request);

        return response()->json(
            $this->requete($filtres)
                ->paginate($filtres['per_page'] ?? 5)
                ->withQueryString()
        );
    }

    /**
     * Export avec les mêmes filtres. GET /api/department-members/export/{excel|pdf}
     */
    public function exporter(Request $request, string $format): Response
    {
        $this->verifierAdmin($request);
        $filtres = $this->filtres($request);

        $lignes = $this->requete($filtres)->get()->map(fn (Department_Member $m) => [
            $m->department?->nom ?? '',
            $m->nom,
            $m->telephone ?? '',
            $m->email ?? '',
            $m->adresse ?? '',
            $m->utilisateur_id ? 'Utilisateur' : 'Externe',
            $m->created_at?->format('d/m/Y') ?? '',
        ]);

        $nom = 'membres_' . now()->format('Y-m-d');

        if ($format === 'pdf') {
            $titre = isset($filtres['department_id'])
                ? Department::find($filtres['department_id'])?->nom
                : 'Tous les départements';

            return Pdf::loadView('exports.membres', ['lignes' => $lignes, 'titre' => $titre])
                ->setPaper('a4', 'landscape')
                ->download("{$nom}.pdf");
        }

        return Excel::download($this->feuilleExcel($lignes), "{$nom}.xlsx");
    }

    /**
     * Ajout (compte ou personne extérieure). POST /api/department-members
     */
    public function store(Department_Member_Request $request): JsonResponse
    {
        $membre = Department_Member::create($this->completer($request->validated()));

        $this->notifier($membre, $request);

        return response()->json([
            'message' => 'Membre ajouté.',
            'data' => $membre->load(self::RELATIONS),
        ], 201);
    }

    /**
     * Affectation directe. POST /api/departments/{department}/affecter/{utilisateur}
     */
    public function affecter(Request $request, Department $department, Utilisateur $utilisateur): JsonResponse
    {
        $this->verifierAdmin($request);

        abort_if($utilisateur->status !== 'actif', 422, 'Ce compte n\'est pas actif.');

        $membre = Department_Member::firstOrCreate(
            ['department_id' => $department->id, 'utilisateur_id' => $utilisateur->id],
            $this->infosCompte($utilisateur)
        );

        abort_unless($membre->wasRecentlyCreated, 422, 'Cette personne est déjà membre de ce département.');

        $this->notifier($membre, $request);

        return response()->json([
            'message' => "{$membre->nom} a été affecté(e) à « {$department->nom} ».",
            'data' => $membre->load(self::RELATIONS),
        ], 201);
    }

    /**
     * Utilisateurs actifs pas encore membres. GET /api/departments/{department}/disponibles
     */
    public function disponibles(Request $request, Department $department): JsonResponse
    {
        $this->verifierAdmin($request);

        $utilisateurs = Utilisateur::where('status', 'actif')
            ->whereDoesntHave('departmentMemberships', fn ($q) => $q->where('department_id', $department->id))
            ->orderBy('nom')
            ->orderBy('prenom')
            ->get(['id', 'nom', 'prenom', 'email', 'numero', 'photo', 'role']);

        return response()->json(['data' => $utilisateurs]);
    }

    /**
     * Détail. GET /api/department-members/{id}
     */
    public function show(Request $request, Department_Member $department_member): JsonResponse
    {
        $this->verifierAdmin($request);

        return response()->json(['data' => $department_member->load(self::RELATIONS)]);
    }

    /**
     * Modification. PUT /api/department-members/{id}
     */
    public function update(Department_Member_Request $request, Department_Member $department_member): JsonResponse
    {
        $department_member->update($this->completer($request->validated()));

        // Nouveau département ou nouveau compte : on prévient
        if ($department_member->wasChanged(['department_id', 'utilisateur_id'])) {
            $this->notifier($department_member, $request);
        }

        return response()->json([
            'message' => 'Membre mis à jour.',
            'data' => $department_member->load(self::RELATIONS),
        ]);
    }

    /**
     * Retrait du département (le compte reste). DELETE /api/department-members/{id}
     */
    public function destroy(Request $request, Department_Member $department_member): JsonResponse
    {
        $this->verifierAdmin($request);

        $department_member->delete();

        return response()->json(['message' => 'Membre retiré du département.']);
    }

    private function filtres(Request $request): array
    {
        return $request->validate([
            'department_id' => ['nullable', 'integer'],
            'search'        => ['nullable', 'string', 'max:100'],
            'type'          => ['nullable', Rule::in(['compte', 'externe'])],
            'per_page'      => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);
    }

    // Requête commune à la liste et aux exports
    private function requete(array $filtres): Builder
    {
        return Department_Member::with(self::RELATIONS)
            ->when($filtres['department_id'] ?? null, fn ($q, $id) => $q->where('department_id', $id))
            ->when($filtres['type'] ?? null, fn ($q, $type) => $type === 'compte'
                ? $q->whereNotNull('utilisateur_id')
                : $q->whereNull('utilisateur_id'))
            ->when($filtres['search'] ?? null, function ($q, $recherche) {
                $like = '%' . addcslashes($recherche, '%_\\') . '%';

                $q->where(fn ($w) => $w
                    ->where('nom', 'like', $like)
                    ->orWhere('telephone', 'like', $like)
                    ->orWhere('email', 'like', $like)
                    ->orWhere('adresse', 'like', $like));
            })
            ->orderBy('nom')
            ->orderBy('id');
    }

    // Pour un compte, nom, téléphone et e-mail viennent de l'utilisateur
    private function completer(array $donnees): array
    {
        if (empty($donnees['utilisateur_id'])) {
            return $donnees;
        }

        return array_merge($donnees, $this->infosCompte(Utilisateur::findOrFail($donnees['utilisateur_id'])));
    }

    private function infosCompte(Utilisateur $u): array
    {
        return [
            'nom'       => trim("{$u->prenom} {$u->nom}"),
            'telephone' => $u->numero,
            'email'     => $u->email,
        ];
    }

    // Seuls les utilisateurs de l'application reçoivent la notification
    private function notifier(Department_Member $membre, Request $request): void
    {
        if (! $membre->utilisateur_id) {
            return;
        }

        try {
            $departement = Department::find($membre->department_id);

            Notification::create([
                'utilisateur_id' => $membre->utilisateur_id,
                'created_by'     => $request->user()->id,
                'type'           => 'system',
                'title'          => 'Bienvenue dans votre département',
                'message'        => "Bonjour {$membre->nom}, vous faites désormais partie du département « {$departement->nom} ». "
                    . 'Heureux de vous compter parmi nous !',
                'is_broadcast'   => false,
                'is_read'        => false,
            ]);
        } catch (\Throwable $e) {
            Log::warning('[Department_Member_Controller] Échec de la notification', [
                'membre_id' => $membre->id,
                'error' => $e->getMessage(),
            ]);
        }
    }

    // Tout en texte : garde le 0 des numéros et bloque les formules
    private function feuilleExcel(Collection $lignes): object
    {
        return new class($lignes->all()) extends DefaultValueBinder implements FromArray, WithHeadings, ShouldAutoSize, WithCustomValueBinder
        {
            public function __construct(private array $lignes) {}

            public function array(): array
            {
                return $this->lignes;
            }

            public function headings(): array
            {
                return ['Département', 'Nom', 'Téléphone', 'E-mail', 'Adresse', 'Type', 'Ajouté le'];
            }

            public function bindValue(Cell $cell, $value)
            {
                $cell->setValueExplicit((string) $value, DataType::TYPE_STRING);

                return true;
            }
        };
    }

    private function verifierAdmin(Request $request): void
    {
        abort_unless($request->user()?->isAdmin(), 403, 'Accès réservé à l\'administrateur.');
    }
}