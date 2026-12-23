<p>Bonjour {{ $utilisateur->prenom }} {{ $utilisateur->nom }},</p>
<p>Votre compte berger sur <strong>EPHPHATA</strong> a été créé.</p>
<ul>
    <li><strong>Email :</strong> {{ $utilisateur->email }}</li>
    <li><strong>Mot de passe temporaire :</strong> <code>{{ $motDePasseTemporaire }}</code></li>
</ul>
<p><a href="{{ $loginUrl }}">Se connecter à EPHPHATA</a></p>