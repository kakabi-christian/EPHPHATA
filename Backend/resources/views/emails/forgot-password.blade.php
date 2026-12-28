<!DOCTYPE html>
<html lang="fr">
<body style="margin:0; padding:24px; background:#FFFFFF; font-family:Arial, sans-serif; color:#1E293B;">
    <div style="max-width:480px; margin:auto; padding:28px; text-align:center; border:1px solid #D4A853; border-top:6px solid #6D28D9; border-radius:16px;">
        <h1 style="margin:0; color:#172554; letter-spacing:4px;">EPHPHATA</h1>
        <p>Bonjour {{ $utilisateur->prenom }},</p>
        <p>Voici votre code pour réinitialiser votre mot de passe :</p>
        <p style="font-size:34px; font-weight:bold; letter-spacing:10px; color:#6D28D9;">{{ $code }}</p>
        <p>Ce code expire dans {{ $expiresInMinutes }} minutes.</p>
        <p style="font-size:13px; color:#475569;">Si vous n'avez rien demandé, ignorez ce message.</p>
    </div>
</body>
</html>