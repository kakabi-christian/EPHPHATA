<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <style>
        @page { margin: 28px 30px 45px; }
        body { font-family: DejaVu Sans, sans-serif; font-size: 11px; color: #1e293b; }
        .entete { background: #172554; color: #fff; padding: 18px 22px; border-bottom: 5px solid #D4A853; }
        .entete h1 { margin: 0 0 4px; font-size: 20px; }
        .entete p { margin: 0; color: #D4A853; font-size: 12px; }
        .stats { width: 100%; margin: 14px 0; border-collapse: separate; border-spacing: 8px 0; }
        .stats td { background: #F5F3FF; border-left: 4px solid #6D28D9; padding: 10px 12px; }
        .stats strong { display: block; font-size: 18px; color: #172554; }
        .liste { width: 100%; border-collapse: collapse; }
        .liste th { background: #6D28D9; color: #fff; text-align: left; padding: 8px; font-size: 10px; }
        .liste td { padding: 8px; border-bottom: 1px solid #e2e8f0; }
        .liste tr:nth-child(even) td { background: #f8fafc; }
        .vide { text-align: center; padding: 25px; }
        .pied { position: fixed; bottom: -28px; left: 0; right: 0; text-align: center; font-size: 9px; color: #64748b; }
    </style>
</head>
<body>
    <div class="pied">EPHPHATA · Généré le {{ now()->format('d/m/Y à H:i') }}</div>

    <div class="entete">
        <h1>Liste des présents au culte</h1>
        <p>
            {{ ucfirst($culte->service_date->locale('fr')->translatedFormat('l j F Y')) }}
            @if($culte->start_time) à {{ substr($culte->start_time, 0, 5) }} @endif
            @if($culte->location) · {{ $culte->location }} @endif
        </p>
    </div>

    <table class="stats">
        <tr>
            <td><strong>{{ $objectif->target_count }}</strong>Objectif</td>
            <td><strong>{{ $presents->count() }}</strong>Présents</td>
            <td><strong>{{ round($presents->count() * 100 / $objectif->target_count) }} %</strong>Atteint</td>
            <td><strong>{{ $objectif->count_per_berger }}</strong>Part par berger</td>
        </tr>
    </table>

    <table class="liste">
        <thead>
            <tr>
                <th>N°</th>
                <th>Date du culte</th>
                <th>Berger</th>
                <th>Brebis</th>
                <th>Téléphone</th>
                <th>Adresse</th>
            </tr>
        </thead>
        <tbody>
            @forelse($presents as $brebis)
                <tr>
                    <td>{{ $loop->iteration }}</td>
                    <td>{{ $culte->service_date->format('d/m/Y') }}</td>
                    <td>{{ trim($brebis->utilisateur?->prenom . ' ' . $brebis->utilisateur?->nom) ?: '—' }}</td>
                    <td><strong>{{ $brebis->nom }}</strong></td>
                    <td>{{ $brebis->numero }}</td>
                    <td>{{ $brebis->adresse ?: '—' }}</td>
                </tr>
            @empty
                <tr><td colspan="6" class="vide">Aucune brebis pointée présente pour ce culte.</td></tr>
            @endforelse
        </tbody>
    </table>
</body>
</html>