<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <title>Liste des utilisateurs</title>
    <style>
        @page { margin: 24px; }
        body { font-family: DejaVu Sans, sans-serif; font-size: 10px; color: #1E293B; }
        h1 { margin: 0; font-size: 18px; color: #172554; }
        .entete { border-bottom: 3px solid #D4A853; padding-bottom: 8px; margin-bottom: 14px; }
        .entete p { margin: 4px 0 0; color: #64748B; }
        table { width: 100%; border-collapse: collapse; }
        th { background: #172554; color: #FFFFFF; text-align: left; padding: 7px 6px; }
        td { padding: 6px; border-bottom: 1px solid #E2E8F0; word-wrap: break-word; }
        tr:nth-child(even) td { background: #F8FAFC; }
    </style>
</head>
<body>
    <div class="entete">
        <h1>EPHPHATA &mdash; Liste des utilisateurs</h1>
        <p>Exportée le {{ now()->format('d/m/Y') }} &middot; {{ $lignes->count() }} utilisateur(s)</p>
    </div>

    <table>
        <thead>
            <tr>
                <th>Nom</th>
                <th>Prénom</th>
                <th>E-mail</th>
                <th>Numéro</th>
                <th>Rôle</th>
                <th>Statut</th>
                <th>Dernière connexion</th>
                <th>Inscrit le</th>
            </tr>
        </thead>
        <tbody>
            @forelse ($lignes as $ligne)
                <tr>
                    @foreach ($ligne as $valeur)
                        <td>{{ $valeur }}</td>
                    @endforeach
                </tr>
            @empty
                <tr>
                    <td colspan="8">Aucun utilisateur.</td>
                </tr>
            @endforelse
        </tbody>
    </table>
</body>
</html>