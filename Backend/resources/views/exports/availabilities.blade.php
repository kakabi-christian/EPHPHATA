<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <title>Disponibilités — EPHPHATA</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 11px; color: #1E293B; margin: 20px; }
        .header { border-bottom: 2px solid #D4A853; padding-bottom: 10px; margin-bottom: 14px; }
        .header h1 { margin: 0; font-size: 18px; color: #172554; }
        .meta { font-size: 11px; color: #475569; margin-top: 4px; }
        .stats { margin-bottom: 14px; }
        .stat { display: inline-block; padding: 5px 10px; margin-right: 8px; border: 1px solid #CBD5E1; border-radius: 4px; background: #F8FAFC; }
        table { width: 100%; border-collapse: collapse; }
        th { background: #172554; color: #FFFFFF; text-align: left; padding: 7px 8px; font-size: 10px; }
        td { border-bottom: 1px solid #E2E8F0; padding: 6px 8px; vertical-align: top; }
        tr:nth-child(even) td { background: #F8FAFC; }
    </style>
</head>
<body>
    <div class="header">
        <h1>EPHPHATA — Liste des présences / disponibilités</h1>
        <div class="meta">
            Culte : <strong>{{ $culteLabel }}</strong> |
            Portée : <strong>{{ $portee }}</strong> |
            Généré le : {{ now()->format('d/m/Y H:i') }}
        </div>
    </div>

    <div class="stats">
        <span class="stat">Total : <strong>{{ $stats['total'] }}</strong></span>
        <span class="stat">Présents : <strong>{{ $stats['present'] }}</strong></span>
        <span class="stat">Absents : <strong>{{ $stats['absent'] }}</strong></span>
        <span class="stat">Incertains : <strong>{{ $stats['incertain'] }}</strong></span>
    </div>

    <table>
        <thead>
            <tr>
                <th>Brebis</th>
                <th>Numéro</th>
                <th>Culte</th>
                <th>Date culte</th>
                <th>Statut</th>
                <th>Motif</th>
                <th>Mis à jour par</th>
                <th>Date MAJ</th>
            </tr>
        </thead>
        <tbody>
            @forelse ($lignes as $ligne)
                <tr>
                    <td>{{ $ligne[0] }}</td>
                    <td>{{ $ligne[1] }}</td>
                    <td>{{ $ligne[2] }}</td>
                    <td>{{ $ligne[3] }}</td>
                    <td>{{ $ligne[4] }}</td>
                    <td>{{ $ligne[5] }}</td>
                    <td>{{ $ligne[6] }}</td>
                    <td>{{ $ligne[7] }}</td>
                </tr>
            @empty
                <tr>
                    <td colspan="8" style="text-align: center; padding: 14px;">Aucune disponibilité à exporter.</td>
                </tr>
            @endforelse
        </tbody>
    </table>
</body>
</html>