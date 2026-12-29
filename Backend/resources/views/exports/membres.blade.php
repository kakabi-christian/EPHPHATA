<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 11px; color: #1e293b; }
        .entete { background: #172554; color: #fff; padding: 16px 20px; border-bottom: 5px solid #D4A853; }
        .entete h1 { margin: 0 0 4px; font-size: 18px; }
        .entete p { margin: 0; color: #D4A853; }
        table { width: 100%; border-collapse: collapse; margin-top: 14px; }
        th { background: #6D28D9; color: #fff; text-align: left; padding: 8px; }
        td { padding: 8px; border-bottom: 1px solid #e2e8f0; }
    </style>
</head>
<body>
    <div class="entete">
        <h1>Membres · {{ $titre }}</h1>
        <p>{{ $lignes->count() }} membre(s) · {{ now()->format('d/m/Y') }}</p>
    </div>
    <table>
        <thead>
            <tr><th>Département</th><th>Nom</th><th>Téléphone</th><th>E-mail</th><th>Adresse</th><th>Type</th><th>Ajouté le</th></tr>
        </thead>
        <tbody>
            @forelse($lignes as $ligne)
                <tr>
                    @foreach($ligne as $valeur)
                        <td>{{ $valeur ?: '—' }}</td>
                    @endforeach
                </tr>
            @empty
                <tr><td colspan="7">Aucun membre pour ces filtres.</td></tr>
            @endforelse
        </tbody>
    </table>
</body>
</html>