<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Avis EPHPHATA</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 11px; color: #172554; }
        h1 { margin: 0 0 4px; font-size: 18px; }
        .meta { color: #475569; font-size: 10px; margin-bottom: 14px; }
        table { width: 100%; border-collapse: collapse; }
        th { background: #172554; color: #ffffff; text-align: left; padding: 8px; font-size: 10px; }
        td { border-bottom: 1px solid #cbd5e1; padding: 8px; vertical-align: top; }
        .note { font-weight: bold; color: #b45309; white-space: nowrap; }
    </style>
</head>
<body>
    <h1>Avis sur l'application EPHPHATA</h1>
    <div class="meta">
        Portée : {{ $portee }} · Total : {{ $lignes->count() }} · Moyenne : {{ number_format($moyenne, 1) }}/5
        @if(!empty($filtres['rating'])) · Note : {{ $filtres['rating'] }}/5 @endif
        @if(!empty($filtres['search'])) · Recherche : "{{ $filtres['search'] }}" @endif
        · Généré le {{ now()->format('d/m/Y H:i') }}
    </div>

    <table>
        <thead>
            <tr>
                <th style="width: 24%;">Personne</th>
                <th style="width: 12%;">Note</th>
                <th style="width: 48%;">Commentaire</th>
                <th style="width: 16%;">Mis à jour</th>
            </tr>
        </thead>
        <tbody>
            @forelse($lignes as $ligne)
                <tr>
                    <td>{{ $ligne['personne'] }}</td>
                    <td class="note">{{ $ligne['rating'] }} / 5</td>
                    <td>{{ $ligne['comment'] }}</td>
                    <td>{{ $ligne['updated_at'] }}</td>
                </tr>
            @empty
                <tr>
                    <td colspan="4" style="text-align: center; color: #64748b;">Aucun avis pour ces filtres.</td>
                </tr>
            @endforelse
        </tbody>
    </table>
</body>
</html>