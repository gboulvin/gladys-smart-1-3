# smart #1 / #3

Überwachen Sie Ihren elektrischen smart #1 / #3 in Gladys: Akku, Reichweite, Laden, Türen, Schloss und Kilometerstand.

## Installation

Öffnen Sie in Gladys **Integrationen** und den Store für externe Integrationen. Suchen Sie **smart #1 / #3** und klicken Sie auf **Installieren**. Warten Sie, bis der Container gestartet ist.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und geben Sie E-Mail und Passwort Ihres smart-Kontos ein (das der smart-App). Wählen Sie ein Aktualisierungsintervall (standardmäßig 5 Minuten; kürzere Intervalle können das Auto wach halten und die 12-V-Batterie entladen). Speichern Sie und klicken Sie auf **Verbindung testen**. Die Integration nutzt nur die smart-Cloud, eine lokale Verbindung gibt es nicht.

## Nutzung

Öffnen Sie den Tab **Entdeckung**: Jedes Fahrzeug des Kontos wird als Gerät angeboten, mit Akkustand, Reichweite, Laden, Angesteckt, Schloss, Türen, Kilometerstand und Innentemperatur. Die Werte sind nur lesbar.

## Szenen und Dashboards

**Auslöser**: _Laden gestartet_, _Laden beendet_, _Akku niedrig (unter 20 %)_, mit Fahrzeugfilter und den Variablen `battery_level` und `range_km`. **Aktion**: _Fahrzeug aktualisieren_ liest das Auto sofort und liefert Akkustand, Reichweite und Ladestatus. **Widget**: _Fahrzeuge_ zeigt Akku und Reichweite live, Laden, Angesteckt und Schloss, mit einer Aktualisieren-Taste.

## Hilfe

Fragen oder Probleme? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-smart-1-3/issues). Diese Integration steht in keiner Verbindung zu smart Automobile.
