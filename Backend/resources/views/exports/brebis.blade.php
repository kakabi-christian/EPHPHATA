<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 11px; color: #1E293B; }
        h1 { color: #172554; border-bottom: 3px solid #D4A853; padding-bottom: 6px; font-size: 18px; }
        table { width: 100%; border-collapse: collapse; }
        th { background: #172554; color: #FFFFFF; text-align: left; }
        th, td { border: 1px solid #CBD5E1; padding: 6px; }
    </style>
</head>
<body>
    <h1>EPHPHATA : liste des brebis ({{ count($lignes) }})</h1>
    <table>
        <thead>
            <tr><th>Nom</th><th>Numéro</th><th>Adresse</th><th>Berger</th><th>Ajoutée le</th></tr>
        </thead>
        <tbody>
            @foreach ($lignes as $ligne)
                <tr>
                    @foreach ($ligne as $valeur)
                        <td>{{ $valeur }}</td>
                    @endforeach
                </tr>
            @endforeach
        </tbody>
    </table>
</body>
</html>