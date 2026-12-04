// Texts shown by the code, in the four languages of the integration.
export const MESSAGES = {
  notConfigured: {
    en: 'Enter your smart account e-mail and password in the configuration.',
    fr: 'Renseignez l’e-mail et le mot de passe de votre compte smart dans la configuration.',
    de: 'Geben Sie E-Mail und Passwort Ihres smart-Kontos in der Konfiguration ein.',
    es: 'Introduzca el correo y la contraseña de su cuenta smart en la configuración.',
  },
  initFailed: {
    en: 'Could not reach the smart cloud, check the credentials and the logs.',
    fr: 'Le cloud smart est injoignable, vérifiez les identifiants et les logs.',
    de: 'Die smart-Cloud ist nicht erreichbar, prüfen Sie Zugangsdaten und Logs.',
    es: 'No se pudo acceder a la nube smart, compruebe las credenciales y los logs.',
  },
  noVehicle: {
    en: 'No vehicle found on this account.',
    fr: 'Aucun véhicule trouvé sur ce compte.',
    de: 'Kein Fahrzeug in diesem Konto gefunden.',
    es: 'No se encontró ningún vehículo en esta cuenta.',
  },
};

export const connectionOk = (count) => ({
  en: `Connected: ${count} vehicle(s) found.`,
  fr: `Connecté : ${count} véhicule(s) trouvé(s).`,
  de: `Verbunden: ${count} Fahrzeug(e) gefunden.`,
  es: `Conectado: ${count} vehículo(s) encontrado(s).`,
});

export const connectionFailed = (reason) => ({
  en: `Connection failed: ${reason}`,
  fr: `Échec de la connexion : ${reason}`,
  de: `Verbindung fehlgeschlagen: ${reason}`,
  es: `Error de conexión: ${reason}`,
});
