<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 10px; color: #1e293b; }
        .entete { background: #172554; color: #fff; padding: 16px 20px; border-bottom: 5px solid #D4A853; }
        h1 { margin: 0 0 4px; font-size: 19px; }
        h2 { color: #172554; border-left: 5px solid #D4A853; padding-left: 8px; font-size: 14px; }
        h3 { color: #6D28D9; font-size: 11px; margin-bottom: 4px; }
        table { width: 100%; border-collapse: collapse; }
        th { background: #6D28D9; color: #fff; text-align: left; padding: 6px; }
        td { padding: 5px 6px; border-bottom: 1px solid #e2e8f0; }
        .chiffres td:first-child { background: #F5F3FF; width: 45%; }
    </style>
</head>
<body>
    <div class="entete">
        <h1>EPHPHATA · Statistiques globales</h1>
        <div>{{ $periode }}@if($berger) · Berger : {{ $berger->prenom }} {{ $berger->nom }}@endif</div>
    </div>

    @foreach($sections as $section)
        <h2>{{ $section['titre'] }}</h2>
        @if($section['chiffres'])
            <table class="chiffres">
                @foreach($section['chiffres'] as $libelle => $valeur)
                    <tr><td>{{ $libelle }}</td><td><strong>{{ $valeur }}</strong></td></tr>
                @endforeach
            </table>
        @endif

        @foreach($section['tableaux'] as $tableau)
            <h3>{{ $tableau['titre'] }}</h3>
            <table>
                <tr>@foreach($tableau['colonnes'] as $colonne)<th>{{ $colonne }}</th>@endforeach</tr>
                @forelse($tableau['lignes'] as $ligne)
                    <tr>@foreach($ligne as $valeur)<td>{{ $valeur }}</td>@endforeach</tr>
                @empty
                    <tr><td colspan="{{ count($tableau['colonnes']) }}">Aucune donnée.</td></tr>
                @endforelse
            </table>
        @endforeach
    @endforeach
</body>
</html>