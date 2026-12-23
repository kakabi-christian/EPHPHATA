<p>Bonjour {{ $utilisateur->prenom }} {{ $utilisateur->nom }},</p>
<p>Utilisez le lien ci-dessous pour réinitialiser votre mot de passe (valable {{ $expiresInMinutes }} minutes) :</p>
<p><a href="{{ $resetUrl }}">Réinitialiser mon mot de passe</a></p> 