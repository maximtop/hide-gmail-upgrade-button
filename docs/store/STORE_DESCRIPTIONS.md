# Store descriptions

Shared full descriptions for Chrome Web Store, Edge Add-ons and Firefox AMO.
See [store overrides](STORE_LISTING.md#generate-store-descriptions) and the
[Chrome checklist](STORE_LISTING.md#chrome-web-store-checklist) before editing.
Keep the independence statement short. Repeating the brand list in the
footer triggered a keyword spam rejection.

Run `pnpm store:descriptions` and use `build/store-descriptions/<store>/<locale>.txt`.
Titles and summaries come from `name` and `description` in
`src/_locales/<locale>/messages.json`.

---

## English (en)

Hide Upgrade and Ask Gemini in the headers of Gmail, Google Drive and Google Docs. In My Drive and folders, hide Ask Gemini and Suggest file moves in the toolbar. There and on the Drive home page, hide the AI actions for selected files and Catch up in file rows. The Gemini menu in Docs and Sheets, and Analyze with Gemini in the Sheets range context menu, are hidden too.

#### Optional sites

- YouTube on desktop. Select "Ask YouTube" under "Buttons to hide" in the popup, or select "Enable on YouTube" on the onboarding page. Grant access to hide Ask YouTube next to search and Ask below videos where YouTube shows them. Uncheck Ask YouTube to restore both controls and their original layout. The browser keeps the permission, so you can turn hiding on again without another prompt. Remove the permission in your browser's extension settings.
- Google Calendar. Use the separate "Enable in Google Calendar" switch to hide Upgrade in the Calendar header. Turning this switch off restores the button and removes Calendar access.

Changes apply in already-open tabs without reloading. The extension keeps matching controls hidden as supported pages update. Its interface is available in 40 languages.

#### Permissions

- Storage keeps your preferences, announcement state and access recovery flags on your device.
- Scripting applies packaged scripts to supported tabs already open at installation or when access was granted.
- Access to mail.google.com, drive.google.com and docs.google.com lets the extension find the controls it hides.
- Access to calendar.google.com is optional and requested through "Enable in Google Calendar".
- Access to www.youtube.com is optional and requested when you enable YouTube hiding.

#### Privacy

No extension account, analytics, data collection or network requests. Page markup used to find controls is processed locally. Privacy policy: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Free and open source: https://github.com/maximtop/hide-gmail-upgrade-button

This extension is not affiliated with, endorsed by, or sponsored by Google.

================================================================================

## Russian (ru)

Расширение скрывает кнопки Upgrade и Ask Gemini в шапке Gmail, Google Диска и Google Документов. В «Моём диске» и папках оно скрывает Ask Gemini и Suggest file moves на панели над списком файлов. Там же и на главной странице Диска скрываются действия ИИ для выбранных файлов и Catch up в строках файлов. В Документах и Таблицах скрывается меню Gemini, а в Таблицах ещё и команда Analyze with Gemini в контекстном меню диапазона.

#### Дополнительные сайты

- YouTube на компьютере. Отметьте «Ask YouTube» в списке кнопок в меню расширения или нажмите «Включить на YouTube» на странице знакомства. После выдачи разрешения расширение скроет Ask YouTube рядом со строкой поиска и Ask под видео, если YouTube их показывает. Снимите отметку, чтобы вернуть обе кнопки и исходное расположение элементов. Разрешение сохранится, и его не придётся выдавать заново при следующем включении. Отозвать его можно в настройках расширения в браузере.
- Google Календарь. Отдельный переключатель «Включить в Google Календаре» скрывает кнопку Upgrade в шапке календаря. Если его выключить, кнопка вернётся, а доступ к календарю будет отозван.

Настройки применяются в открытых вкладках без перезагрузки. Кнопки остаются скрытыми при обновлении содержимого страниц. Интерфейс доступен на 40 языках.

#### Разрешения простыми словами

- Хранилище сохраняет на устройстве настройки, состояние уведомления и отметки для восстановления работы при сбое доступа.
- Разрешение на запуск скриптов применяется к вкладкам, уже открытым на момент установки или выдачи доступа.
- Доступ к mail.google.com, drive.google.com и docs.google.com нужен для поиска кнопок на этих сайтах.
- Необязательный доступ к calendar.google.com запрашивается через «Включить в Google Календаре».
- Необязательный доступ к www.youtube.com запрашивается при включении скрытия кнопок YouTube.

#### Приватность

Расширение не требует собственной учётной записи, не собирает данные, не использует аналитику и не делает сетевых запросов. Разметка, необходимая для поиска кнопок, обрабатывается на устройстве. Политика конфиденциальности: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Бесплатно, с открытым исходным кодом: https://github.com/maximtop/hide-gmail-upgrade-button

Расширение не аффилировано с Google и не спонсируется им.

================================================================================

## German (de)

Blenden Sie Upgrade und Ask Gemini in der Kopfzeile von Gmail, Google Drive und Google Docs aus. In „Meine Ablage“ und in Ordnern lassen sich Ask Gemini und Suggest file moves in der Symbolleiste ausblenden. Dort und auf der Startseite von Drive verschwinden auch die KI-Aktionen für ausgewählte Dateien und Catch up in den Dateizeilen. Außerdem werden das Menü Gemini in Docs und Google Sheets sowie Analyze with Gemini im Kontextmenü eines Bereichs in Google Sheets ausgeblendet.

#### Optionale Websites

- YouTube am Computer. Wählen Sie im Erweiterungsmenü „Ask YouTube“ oder auf der Einführungsseite „Auf YouTube aktivieren“. Wenn Sie den Zugriff erlauben, blendet die Erweiterung Ask YouTube neben der Suche und Ask unter Videos aus, sofern YouTube diese Schaltflächen anzeigt. Deaktivieren Sie die Einstellung, um beide Schaltflächen und die ursprüngliche Anordnung wiederherzustellen. Die Berechtigung bleibt bestehen. Sie können den Zugriff in den Erweiterungseinstellungen Ihres Browsers widerrufen.
- Google Kalender. Der separate Schalter „In Google Kalender aktivieren“ blendet Upgrade in der Kopfzeile aus. Beim Ausschalten erscheint die Schaltfläche wieder und der Kalenderzugriff wird entzogen.

Änderungen gelten auch für offene Tabs ohne erneutes Laden. Die Schaltflächen bleiben ausgeblendet, wenn sich unterstützte Seiten aktualisieren. Die Oberfläche ist in 40 Sprachen verfügbar.

#### Berechtigungen

- Der Speicher hält Einstellungen, den Status des Hinweises und Angaben zur Wiederherstellung bei Zugriffsstörungen auf Ihrem Gerät.
- Die Skriptberechtigung wendet mitgelieferte Skripte auf Tabs an, die bei der Installation oder beim Erteilen des Zugriffs offen waren.
- Der Zugriff auf mail.google.com, drive.google.com und docs.google.com dient zum Auffinden der Schaltflächen.
- Zugriff auf calendar.google.com ist optional und wird über „In Google Kalender aktivieren“ angefragt.
- Zugriff auf www.youtube.com ist optional und wird beim Aktivieren der YouTube-Funktion angefragt.

#### Datenschutz

Kein Erweiterungskonto, keine Analysedienste, keine Datenerhebung und keine Netzwerkanfragen. Der Code zum Auffinden der Schaltflächen wird lokal verarbeitet. Datenschutzerklärung: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Kostenlos und quelloffen: https://github.com/maximtop/hide-gmail-upgrade-button

Die Erweiterung ist unabhängig von Google und wird weder von Google empfohlen noch gesponsert.

================================================================================

## French (fr)

Masquez Upgrade et Ask Gemini dans l’en-tête de Gmail, Google Drive et Google Docs. Dans Mon Drive et les dossiers, masquez Ask Gemini et Suggest file moves dans la barre d’outils. À ces endroits et sur la page d’accueil de Drive, masquez aussi les actions d’IA pour les fichiers sélectionnés et Catch up sur les lignes de fichiers. Le menu Gemini dans Docs et Sheets ainsi qu’Analyze with Gemini dans le menu contextuel d’une plage Sheets sont également masqués.

#### Sites facultatifs

- YouTube sur ordinateur. Cochez « Ask YouTube » dans le menu de l’extension ou choisissez « Activer sur YouTube » sur la page de présentation. Une fois l’accès accordé, l’extension masque Ask YouTube à côté de la recherche et Ask sous les vidéos lorsque YouTube les affiche. Décochez la case pour rétablir les deux boutons et leur disposition d’origine. Le navigateur conserve l’autorisation. Vous pouvez retirer l’accès dans les paramètres d’extension du navigateur.
- Google Agenda. Le réglage distinct « Activer dans Google Agenda » masque Upgrade dans l’en-tête de l’agenda. Désactivez-le pour rétablir le bouton et retirer l’accès à l’agenda.

Les réglages s’appliquent aux onglets déjà ouverts, sans rechargement. Le masquage reste actif lorsque les pages compatibles se mettent à jour. L’interface est disponible en 40 langues.

#### Les autorisations, en clair

- Le stockage conserve sur votre appareil vos préférences, l’état de l’annonce et des indicateurs pour rétablir le fonctionnement en cas de problème d’accès.
- L’autorisation d’exécuter des scripts applique les scripts inclus aux onglets déjà ouverts lors de l’installation ou de l’octroi de l’accès.
- L’accès à mail.google.com, drive.google.com et docs.google.com sert à repérer les boutons sur ces sites.
- L’accès facultatif à calendar.google.com est demandé via « Activer dans Google Agenda ».
- L’accès facultatif à www.youtube.com est demandé lorsque vous activez le masquage sur YouTube.

#### Confidentialité

Aucun compte d’extension, aucune analyse d’utilisation, aucune collecte de données, aucune requête réseau. Le code des pages utilisé pour repérer les boutons est traité localement. Politique de confidentialité : https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Gratuite et libre : https://github.com/maximtop/hide-gmail-upgrade-button

Cette extension est indépendante de Google et n’est ni approuvée ni parrainée par Google.

================================================================================

## Spanish (es)

Oculta Upgrade y Ask Gemini en la cabecera de Gmail, Google Drive y Google Docs. En Mi unidad y en las carpetas, también puedes ocultar Ask Gemini y Suggest file moves en la barra de herramientas. Ahí y en la página principal de Drive se ocultan además las acciones de IA para los archivos seleccionados y Catch up en las filas de archivos. También se ocultan el menú Gemini en Documentos y Hojas de cálculo, y Analyze with Gemini en el menú contextual de un intervalo en Hojas de cálculo.

#### Sitios opcionales

- YouTube en ordenador. Marca «Ask YouTube» en el menú de la extensión o pulsa «Activar en YouTube» en la página de bienvenida. Al conceder el acceso, la extensión oculta Ask YouTube junto al buscador y Ask debajo de los vídeos cuando YouTube muestra esos botones. Desmarca la casilla para recuperar ambos botones y la disposición original. El navegador conserva el permiso. Puedes revocar el acceso en los ajustes de extensiones del navegador.
- Google Calendar. Usa el ajuste independiente «Activar en Google Calendar» para ocultar Upgrade en la cabecera. Al desactivarlo, el botón vuelve a aparecer y se revoca el acceso al calendario.

Los cambios se aplican a las pestañas abiertas sin recargar. Los botones siguen ocultos al actualizarse las páginas compatibles. La interfaz está disponible en 40 idiomas.

#### Permisos

- El almacenamiento guarda en tu dispositivo tus preferencias, el estado del aviso y los indicadores para recuperar el funcionamiento tras un problema de acceso.
- El permiso de scripts aplica los scripts incluidos a las pestañas que ya estaban abiertas al instalar la extensión o al conceder acceso.
- El acceso a mail.google.com, drive.google.com y docs.google.com permite localizar los botones en esos sitios.
- El acceso opcional a calendar.google.com se solicita mediante «Activar en Google Calendar».
- El acceso opcional a www.youtube.com se solicita al activar la función para YouTube.

#### Privacidad

Sin cuenta de la extensión, sin analítica, sin recogida de datos y sin peticiones de red. El código de la página utilizado para localizar los botones se procesa en tu dispositivo. Política de privacidad: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Gratuita y de código abierto: https://github.com/maximtop/hide-gmail-upgrade-button

Esta extensión es independiente de Google y no cuenta con su respaldo ni patrocinio.

================================================================================

## Spanish, Latin America (es_419)

Oculta Upgrade y Ask Gemini en el encabezado de Gmail, Google Drive y Google Docs. En Mi unidad y en las carpetas, puedes ocultar Ask Gemini y Suggest file moves en la barra de herramientas. Ahí y en la página principal de Drive también se ocultan las acciones de IA para los archivos seleccionados y Catch up en las filas de archivos. Además, se ocultan el menú Gemini en Documentos y Hojas de cálculo, y Analyze with Gemini en el menú contextual de un rango en Hojas de cálculo.

#### Sitios opcionales

- YouTube en computadora. Marca «Ask YouTube» en el menú de la extensión o selecciona «Activar en YouTube» en la página de bienvenida. Cuando concedes el acceso, la extensión oculta Ask YouTube junto a la búsqueda y Ask debajo de los videos siempre que YouTube muestre esos botones. Desmarca la casilla para recuperar los dos botones y la disposición original. Tu navegador conserva el permiso. Para revocar el acceso, ve a la configuración de extensiones del navegador.
- Google Calendar. Usa la opción independiente «Activar en Google Calendar» para ocultar Upgrade en el encabezado. Si la desactivas, el botón vuelve a aparecer y se revoca el acceso al calendario.

Los cambios se aplican en las pestañas abiertas sin tener que recargarlas. Los botones se mantienen ocultos cuando se actualizan las páginas compatibles. La interfaz está disponible en 40 idiomas.

#### Permisos

- El almacenamiento guarda en tu dispositivo tus preferencias, el estado del aviso y los indicadores para recuperar el funcionamiento después de un problema de acceso.
- El permiso de scripts aplica los scripts incluidos a las pestañas abiertas al instalar la extensión o al otorgar acceso.
- El acceso a mail.google.com, drive.google.com y docs.google.com permite encontrar los botones en esos sitios.
- El acceso opcional a calendar.google.com se solicita mediante «Activar en Google Calendar».
- El acceso opcional a www.youtube.com se solicita al activar la opción para YouTube.

#### Privacidad

Sin cuenta de la extensión, análisis de uso, recopilación de datos ni solicitudes de red. El código de las páginas que se usa para localizar los botones se procesa en tu dispositivo. Política de privacidad: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Gratuita y de código abierto: https://github.com/maximtop/hide-gmail-upgrade-button

Esta extensión es independiente de Google y no cuenta con su respaldo ni patrocinio.

================================================================================

## Italian (it)

Scegli quali pulsanti nascondere in Gmail, Google Drive e Google Docs. Puoi attivare separatamente il supporto per Google Calendar e per YouTube nella versione desktop.

#### Funzionalità principali

- Nasconde Upgrade e Ask Gemini nell’intestazione di Gmail, Google Drive e Google Docs.
- In Il mio Drive e nelle cartelle nasconde Ask Gemini e Suggest file moves dalla barra sopra l’elenco dei file. Qui e nella home page di Drive nasconde anche le azioni IA per i file selezionati e Catch up nelle righe dei file.
- Nasconde il menu Gemini in Documenti e Fogli, e Analyze with Gemini nel menu contestuale di un intervallo in Fogli.
- Per nascondere Upgrade in Calendar, attiva «Attiva in Google Calendar» nella finestra dell’estensione.
- Una sola casella nel pannello dell’estensione nasconde Ask YouTube accanto al campo di ricerca e Ask sotto i video. Quando la deselezioni, tornano entrambi i pulsanti e la disposizione originale. L’accesso a YouTube resta autorizzato.
- Le modifiche si applicano alle schede supportate già aperte, senza ricaricarle. L’interfaccia è disponibile in 40 lingue.

#### Quando Google cambia qualcosa

L’estensione nasconde un pulsante solo quando lo riconosce con certezza. Se un pulsante ricompare dopo una modifica del sito, puoi usare «Segnala un problema» nella finestra dell’estensione.

#### I permessi, in parole semplici

- Archiviazione — salva sul dispositivo le impostazioni, lo stato dell’annuncio e le informazioni necessarie per riprovare un’operazione non riuscita.
- Script — applica l’estensione alle schede supportate già aperte al momento dell’installazione o quando concedi l’accesso.
- Accesso a mail.google.com, drive.google.com e docs.google.com — necessario per nascondere i pulsanti in questi siti.
- Accesso a calendar.google.com (facoltativo) — viene richiesto quando attivi «Attiva in Google Calendar» e revocato quando disattivi l’opzione.
- Accesso a www.youtube.com (facoltativo) — viene richiesto quando selezioni «Ask YouTube». Puoi revocarlo nelle impostazioni dell’estensione nel browser.

#### Privacy

L’estensione non richiede un account, non raccoglie dati, non usa strumenti di analisi e non effettua richieste di rete. Le impostazioni e gli altri dati operativi rimangono nel browser.

Informativa sulla privacy — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Gratuita e open source — https://github.com/maximtop/hide-gmail-upgrade-button

Questa estensione è indipendente da Google.

================================================================================

## Portuguese, Brazil (pt_BR)

Escolha quais botões ocultar no Gmail, no Google Drive e no Google Docs. O suporte ao Google Agenda e ao YouTube no computador pode ser ativado separadamente.

#### Principais recursos

- Oculta Upgrade e Ask Gemini no cabeçalho do Gmail, do Google Drive e do Google Docs.
- No Meu Drive e nas pastas, oculta Ask Gemini e Suggest file moves na barra acima da lista de arquivos. Nesses locais e na página inicial do Drive, também oculta as ações de IA para arquivos selecionados e Catch up nas linhas de arquivos.
- Oculta o menu Gemini no Docs e no Planilhas, e Analyze with Gemini no menu de contexto de um intervalo no Planilhas.
- Para ocultar Upgrade no Google Agenda, marque «Ativar no Google Agenda» no painel da extensão.
- Uma única opção oculta Ask YouTube ao lado da barra de pesquisa e Ask abaixo dos vídeos. Ao desmarcá-la, os dois botões voltam à posição original e a permissão de acesso é mantida.
- As alterações valem para as abas compatíveis já abertas, sem precisar recarregar. Interface em 40 idiomas.

#### Quando o Google muda algo

A extensão só oculta um botão quando consegue identificá-lo com segurança. Se um botão reaparecer após uma mudança no site, use «Relatar um problema» no painel da extensão.

#### Permissões

- Armazenamento — guarda no dispositivo as configurações, o estado do aviso e as informações necessárias para tentar de novo uma operação que falhou.
- Scripts — aplica a extensão às abas compatíveis que já estavam abertas na instalação ou quando você concede acesso.
- Acesso a mail.google.com, drive.google.com e docs.google.com — necessário para ocultar os botões nesses sites.
- Acesso a calendar.google.com (opcional) — solicitado quando você marca «Ativar no Google Agenda» e removido ao desmarcar a opção.
- Acesso a www.youtube.com (opcional) — solicitado quando você marca «Ask YouTube». Você pode remover a permissão nas configurações da extensão no navegador.

#### Privacidade

A extensão não exige conta, não coleta dados, não usa ferramentas de análise e não faz solicitações de rede. As configurações e os demais dados de funcionamento ficam no navegador.

Política de privacidade — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Gratuita e de código aberto — https://github.com/maximtop/hide-gmail-upgrade-button

Esta extensão é independente do Google.

================================================================================

## Portuguese, Portugal (pt_PT)

Escolha os botões a ocultar no Gmail, no Google Drive e no Google Docs. Pode ativar separadamente o suporte para o Calendário Google e para o YouTube no computador.

#### Funcionalidades principais

- Oculta Upgrade e Ask Gemini no cabeçalho do Gmail, do Google Drive e do Google Docs.
- Em «O meu disco» e nas pastas, oculta Ask Gemini e Suggest file moves na barra acima da lista de ficheiros. Nesses locais e na página inicial do Drive, também oculta as ações de IA para ficheiros selecionados e Catch up nas linhas de ficheiros.
- Oculta o menu Gemini no Docs e no Sheets, e Analyze with Gemini no menu de contexto de um intervalo no Sheets.
- Para ocultar Upgrade no Calendário Google, selecione «Ativar no Calendário Google» no painel da extensão.
- Uma única opção oculta Ask YouTube junto ao campo de pesquisa e Ask por baixo dos vídeos. Ao desmarcá-la, os dois botões voltam à posição original e a permissão de acesso mantém-se.
- As alterações aplicam-se aos separadores compatíveis já abertos, sem os recarregar. A interface está disponível em 40 idiomas.

#### Quando a Google altera a interface

A extensão só oculta um botão quando o consegue identificar com segurança. Se um botão reaparecer após uma alteração do site, use «Comunicar um problema» no painel da extensão.

#### Permissões

- Armazenamento — guarda no dispositivo as definições, o estado do aviso e as informações necessárias para repetir uma operação que falhou.
- Scripts — aplica a extensão aos separadores compatíveis que já estavam abertos quando a instalou ou quando concedeu acesso.
- Acesso a mail.google.com, drive.google.com e docs.google.com — necessário para ocultar botões nestes sites.
- Acesso a calendar.google.com (opcional) — é pedido quando seleciona «Ativar no Calendário Google» e retirado quando desmarca a opção.
- Acesso a www.youtube.com (opcional) — é pedido quando seleciona «Ask YouTube». Pode retirar esta permissão nas definições da extensão no navegador.

#### Privacidade

A extensão não exige uma conta, não recolhe dados, não usa ferramentas de análise e não faz pedidos de rede. As definições e os restantes dados de funcionamento ficam no navegador.

Política de privacidade — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Gratuita e de código aberto — https://github.com/maximtop/hide-gmail-upgrade-button

Esta extensão é independente da Google.

================================================================================

## Dutch (nl)

Kies welke knoppen u wilt verbergen in Gmail, Google Drive en Google Docs. Ondersteuning voor Google Agenda en YouTube op de computer kunt u afzonderlijk inschakelen.

#### Belangrijkste functies

- Verbergt Upgrade en Ask Gemini bovenaan in Gmail, Google Drive en Google Docs.
- Verbergt Ask Gemini en Suggest file moves in de werkbalk boven de bestanden in Mijn Drive en in mappen. Verbergt daar en op de startpagina van Drive ook de AI-acties voor geselecteerde bestanden en Catch up in bestandsrijen.
- Verbergt het menu Gemini in Documenten en Spreadsheets, en Analyze with Gemini in het contextmenu van een bereik in Spreadsheets.
- Vink «Inschakelen in Google Agenda» aan in het extensievenster om Upgrade in Google Agenda te verbergen.
- Met één selectievakje verbergt u Ask YouTube naast het zoekveld en Ask onder video’s. Schakelt u de optie uit, dan keren beide knoppen terug op hun oorspronkelijke plek en blijft de toegang tot YouTube behouden.
- Wijzigingen gelden meteen voor geopende tabbladen op ondersteunde sites, zonder ze opnieuw te laden. De interface is beschikbaar in 40 talen.

#### Als Google iets verandert

De extensie verbergt een knop alleen als die met zekerheid te herkennen is. Verschijnt een knop opnieuw na een wijziging op de site, gebruik dan «Een probleem melden» in het extensievenster.

#### Machtigingen

- Opslag — bewaart op uw apparaat de instellingen, de status van de melding en informatie om iets opnieuw te proberen nadat een bewerking is mislukt.
- Scripts — past de extensie toe op ondersteunde tabbladen die bij de installatie of bij het verlenen van toegang al openstaan.
- Toegang tot mail.google.com, drive.google.com en docs.google.com — nodig om knoppen op die websites te verbergen.
- Toegang tot calendar.google.com (optioneel) — wordt gevraagd wanneer u «Inschakelen in Google Agenda» aanvinkt en wordt ingetrokken wanneer u die optie uitzet.
- Toegang tot www.youtube.com (optioneel) — wordt gevraagd wanneer u «Ask YouTube» aanvinkt. U kunt de toegang intrekken in de instellingen voor de extensie in uw browser.

#### Privacy

De extensie vraagt geen account, verzamelt geen gegevens, gebruikt geen analysetools en doet geen netwerkverzoeken. Instellingen en andere gegevens die nodig zijn voor de werking blijven in uw browser.

Privacybeleid — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Gratis en open source — https://github.com/maximtop/hide-gmail-upgrade-button

Deze extensie is onafhankelijk van Google.

================================================================================

## Danish (da)

Vælg, hvilke knapper du vil skjule i Gmail, Google Drev og Google Docs. Du kan slå understøttelse af Google Kalender og YouTube på computeren til hver for sig.

#### Vigtigste funktioner

- Skjuler Upgrade og Ask Gemini øverst i Gmail, Google Drev og Google Docs.
- Skjuler Ask Gemini og Suggest file moves i værktøjslinjen over listen med filer i Mit drev og i mapper. Der og på startsiden i Drev skjuler den også AI-handlinger for valgte filer og Catch up i filrækker.
- Skjuler menuen Gemini i Docs og Sheets samt Analyze with Gemini i genvejsmenuen for et område i Sheets.
- Slå «Aktivér i Google Kalender» til i udvidelsens vindue for at skjule Upgrade i Google Kalender.
- Ét afkrydsningsfelt skjuler Ask YouTube ved siden af søgefeltet og Ask under videoer. Fjerner du markeringen, vender begge knapper tilbage til deres oprindelige placering, og adgangen til YouTube bevares.
- Ændringerne træder i kraft i åbne faner på understøttede websteder uden genindlæsning. Brugerfladen findes på 40 sprog.

#### Når Google ændrer noget

Udvidelsen skjuler kun en knap, når den kan genkendes sikkert. Dukker en knap op igen, efter at webstedet er blevet ændret, kan du bruge «Rapportér et problem» i udvidelsens vindue.

#### Tilladelser

- Lagring — gemmer indstillinger, status for meddelelsen og de oplysninger, der er nødvendige for at prøve igen efter en fejl. Alt gemmes på din enhed.
- Scripts — anvender udvidelsen på understøttede faner, der allerede er åbne ved installationen, eller når du giver adgang.
- Adgang til mail.google.com, drive.google.com og docs.google.com — bruges til at skjule knapper på disse websteder.
- Adgang til calendar.google.com (valgfri) — udvidelsen beder om adgang, når du slår «Aktivér i Google Kalender» til. Adgangen fjernes, når du slår funktionen fra.
- Adgang til www.youtube.com (valgfri) — udvidelsen beder om adgang, når du markerer «Ask YouTube». Du kan fjerne tilladelsen i browserens indstillinger for udvidelsen.

#### Privatliv

Udvidelsen kræver ingen konto, indsamler ingen data, bruger ingen analyseværktøjer og sender ingen netværksforespørgsler. Dine indstillinger og øvrige driftsdata forbliver i browseren.

Privatlivspolitik — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Gratis og med åben kildekode — https://github.com/maximtop/hide-gmail-upgrade-button

Udvidelsen er uafhængig af Google.

================================================================================

## Swedish (sv)

Välj vilka knappar du vill dölja i Gmail, Google Drive och Google Dokument. Du kan aktivera stödet för Google Kalender och YouTube på datorn var för sig.

#### Viktigaste funktionerna

- Döljer Upgrade och Ask Gemini högst upp i Gmail, Google Drive och Google Dokument.
- Döljer Ask Gemini och Suggest file moves i verktygsfältet ovanför fillistan i Min enhet och i mappar. Där och på startsidan i Drive döljer tillägget även AI-åtgärder för markerade filer och Catch up på filraderna.
- Döljer menyn Gemini i Dokument och Kalkylark samt Analyze with Gemini i snabbmenyn för ett område i Kalkylark.
- Slå på «Aktivera i Google Kalender» i tilläggets fönster för att dölja Upgrade i Google Kalender.
- En kryssruta döljer Ask YouTube bredvid sökfältet och Ask under videor. När du avmarkerar rutan återgår båda knapparna till sina ursprungliga platser och behörigheten för YouTube finns kvar.
- Ändringar gäller direkt i öppna flikar på webbplatser som stöds, utan att du behöver läsa in sidan på nytt. Gränssnittet finns på 40 språk.

#### När Google ändrar något

Tillägget döljer bara en knapp när den går att identifiera säkert. Om en knapp kommer tillbaka efter en ändring på webbplatsen kan du använda «Rapportera ett problem» i tilläggets fönster.

#### Behörigheter

- Lagring — sparar inställningar, meddelandets status och uppgifter som behövs för att försöka igen vid ett fel. Allt sparas på din enhet.
- Skript — tillämpar tillägget på flikar som redan är öppna på webbplatser som stöds när du installerar tillägget eller beviljar åtkomst.
- Åtkomst till mail.google.com, drive.google.com och docs.google.com — behövs för att dölja knappar på dessa webbplatser.
- Åtkomst till calendar.google.com (valfri) — begärs när du slår på «Aktivera i Google Kalender» och tas bort när du stänger av alternativet.
- Åtkomst till www.youtube.com (valfri) — begärs när du markerar «Ask YouTube». Du kan återkalla behörigheten i webbläsarens inställningar för tillägget.

#### Integritet

Tillägget kräver inget konto, samlar inte in data, använder inga analysverktyg och gör inga nätverksanrop. Inställningar och andra uppgifter som behövs för att tillägget ska fungera stannar i webbläsaren.

Integritetspolicy — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Gratis och med öppen källkod — https://github.com/maximtop/hide-gmail-upgrade-button

Tillägget är oberoende av Google.

================================================================================

## Norwegian (nb)

Velg hvilke knapper du vil skjule i Gmail, Google Disk og Google Dokumenter. Du kan slå på støtte for Google Kalender og YouTube på datamaskinen hver for seg.

#### Hovedfunksjoner

- Skjuler Upgrade og Ask Gemini øverst i Gmail, Google Disk og Google Dokumenter.
- Skjuler Ask Gemini og Suggest file moves i verktøylinjen over fillisten i Min disk og i mapper. Der og på startsiden i Disk skjuler utvidelsen også KI-handlinger for valgte filer og Catch up i filradene.
- Skjuler menyen Gemini i Dokumenter og Regneark samt Analyze with Gemini i hurtigmenyen for et område i Regneark.
- Slå på «Aktiver i Google Kalender» i utvidelsesvinduet for å skjule Upgrade i Google Kalender.
- Én avmerkingsboks skjuler Ask YouTube ved siden av søkefeltet og Ask under videoer. Hvis du fjerner avmerkingen, kommer begge knappene tilbake på sin opprinnelige plass, og YouTube-tilgangen beholdes.
- Endringer trer i kraft i åpne faner på støttede nettsteder uten at siden må lastes inn på nytt. Grensesnittet finnes på 40 språk.

#### Når Google endrer noe

Utvidelsen skjuler bare en knapp når den kan gjenkjennes med sikkerhet. Hvis en knapp kommer tilbake etter en endring på nettstedet, kan du bruke «Rapporter et problem» i utvidelsesvinduet.

#### Tillatelser

- Lagring — lagrer innstillingene, status for varselet og opplysninger som trengs for å prøve på nytt etter en feil, på enheten din.
- Skript — aktiverer utvidelsen i faner på støttede nettsteder som allerede er åpne når du installerer utvidelsen eller gir tilgang.
- Tilgang til mail.google.com, drive.google.com og docs.google.com — brukes til å skjule knapper på disse nettstedene.
- Tilgang til calendar.google.com (valgfri) — utvidelsen ber om tilgang når du slår på «Aktiver i Google Kalender». Tilgangen fjernes når du slår av alternativet.
- Tilgang til www.youtube.com (valgfri) — utvidelsen ber om tilgang når du merker av for «Ask YouTube». Du kan fjerne tillatelsen i nettleserens innstillinger for utvidelsen.

#### Personvern

Utvidelsen krever ingen konto, samler ikke inn data, bruker ingen analyseverktøy og sender ingen nettverksforespørsler. Innstillingene og andre opplysninger utvidelsen trenger for å fungere, blir værende i nettleseren.

Personvernerklæring — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Gratis og med åpen kildekode — https://github.com/maximtop/hide-gmail-upgrade-button

Utvidelsen er uavhengig av Google.

================================================================================

## Finnish (fi)

Valitse, mitkä painikkeet haluat piilottaa Gmailissa, Google Drivessa ja Google Docsissa. Voit ottaa Google Kalenterin ja YouTuben tietokoneversion tuen käyttöön erikseen.

#### Tärkeimmät ominaisuudet

- Piilottaa Upgrade- ja Ask Gemini -painikkeet Gmailin, Google Driven ja Google Docsin yläpalkista.
- Piilottaa Ask Gemini- ja Suggest file moves -painikkeet tiedostoluettelon yläpuolella olevasta työkalupalkista Omassa Drivessa ja kansioissa. Piilottaa niissä ja Driven etusivulla myös valittujen tiedostojen tekoälytoiminnot ja tiedostorivien Catch up -painikkeen.
- Piilottaa Docsissa ja Sheetsissä Gemini-valikon sekä Sheetsissä alueen pikavalikosta Analyze with Gemini -komennon.
- Voit piilottaa Upgrade-painikkeen Google Kalenterissa valitsemalla laajennuksen ikkunassa «Ota käyttöön Google Kalenterissa».
- Yksi valintaruutu piilottaa Ask YouTube -painikkeen hakukentän vierestä ja Ask-painikkeen videoiden alta. Kun poistat valinnan, molemmat painikkeet palaavat alkuperäisille paikoilleen ja YouTuben käyttöoikeus säilyy.
- Muutokset tulevat voimaan tuettujen sivustojen avoimilla välilehdillä ilman sivun uudelleenlatausta. Käyttöliittymä on saatavilla 40 kielellä.

#### Kun Google muuttaa jotain

Laajennus piilottaa painikkeen vain, jos se tunnistaa sen varmasti. Jos painike palaa sivuston muutoksen jälkeen, valitse laajennuksen ikkunasta «Ilmoita ongelmasta».

#### Käyttöoikeudet selkokielellä

- Tallennustila — säilyttää laitteellasi asetukset, ilmoituksen tilan ja tiedon siitä, mitä toimintoa pitää yrittää uudelleen.
- Skriptit — ottaa laajennuksen käyttöön tuettujen sivustojen välilehdillä, jotka ovat jo avoinna asennuksen tai käyttöoikeuden myöntämisen yhteydessä.
- Pääsy osoitteisiin mail.google.com, drive.google.com ja docs.google.com — käytetään painikkeiden piilottamiseen näillä sivustoilla.
- Pääsy osoitteeseen calendar.google.com (valinnainen) — laajennus pyytää luvan, kun valitset «Ota käyttöön Google Kalenterissa». Lupa poistetaan, kun poistat valinnan.
- Pääsy osoitteeseen www.youtube.com (valinnainen) — laajennus pyytää luvan, kun valitset «Ask YouTube». Voit perua luvan selaimen laajennusasetuksista.

#### Yksityisyys

Laajennus ei vaadi tiliä, kerää tietoja, käytä analytiikkaa eikä tee verkkopyyntöjä. Asetukset ja muut laajennuksen toimintaan tarvittavat tiedot pysyvät selaimessasi.

Tietosuojakäytäntö — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Maksuton ja avoimen lähdekoodin laajennus — https://github.com/maximtop/hide-gmail-upgrade-button

Laajennus on Googlesta riippumaton.

================================================================================

## Polish (pl)

Wybierz, które przyciski ukryć w Gmailu, na Dysku Google i w Dokumentach Google. Obsługę Kalendarza Google i YouTube na komputerze możesz włączyć niezależnie.

#### Najważniejsze funkcje

- Ukrywa przyciski Upgrade i Ask Gemini u góry Gmaila, Dysku Google i Dokumentów Google.
- W sekcji Mój dysk i w folderach ukrywa Ask Gemini i Suggest file moves na pasku nad listą plików. Tam oraz na stronie głównej Dysku ukrywa też działania AI dla zaznaczonych plików i Catch up w wierszach plików.
- Ukrywa menu Gemini w Dokumentach i Arkuszach oraz Analyze with Gemini w menu kontekstowym zakresu w Arkuszach.
- Aby ukryć Upgrade w Kalendarzu Google, wybierz „Włącz w Kalendarzu Google” w oknie rozszerzenia.
- Jedno pole wyboru ukrywa Ask YouTube obok pola wyszukiwania i Ask pod filmami. Po jego odznaczeniu oba przyciski wracają na swoje miejsca, a uprawnienie dostępu do YouTube pozostaje aktywne.
- Zmiany działają od razu w otwartych kartach obsługiwanych witryn, bez odświeżania strony. Interfejs jest dostępny w 40 językach.

#### Gdy Google coś zmienia

Rozszerzenie ukrywa przycisk tylko wtedy, gdy potrafi go jednoznacznie rozpoznać. Jeśli po zmianie witryny przycisk się pojawi, wybierz „Zgłoś problem” w oknie rozszerzenia.

#### Uprawnienia

- Pamięć — zapisuje na urządzeniu ustawienia, stan powiadomienia i informacje potrzebne do ponowienia operacji po błędzie.
- Skrypty — stosują rozszerzenie w kartach obsługiwanych witryn, które były otwarte podczas instalacji lub w chwili udzielenia dostępu.
- Dostęp do mail.google.com, drive.google.com i docs.google.com — potrzebny do ukrywania przycisków w tych witrynach.
- Dostęp do calendar.google.com (opcjonalny) — rozszerzenie prosi o niego po wybraniu opcji „Włącz w Kalendarzu Google”. Po wyłączeniu opcji dostęp jest cofany.
- Dostęp do www.youtube.com (opcjonalny) — rozszerzenie prosi o niego po zaznaczeniu opcji „Ask YouTube”. Uprawnienie możesz cofnąć w ustawieniach rozszerzenia w przeglądarce.

#### Prywatność

Rozszerzenie nie wymaga konta, nie zbiera danych, nie używa narzędzi analitycznych i nie wysyła żądań sieciowych. Ustawienia i inne dane potrzebne do działania pozostają w przeglądarce.

Polityka prywatności — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Bezpłatne rozszerzenie o otwartym kodzie źródłowym — https://github.com/maximtop/hide-gmail-upgrade-button

Rozszerzenie jest niezależne od Google.

================================================================================

## Czech (cs)

Vyberte si, která tlačítka chcete skrýt v Gmailu, na Disku Google a v Dokumentech Google. Podporu Kalendáře Google a YouTube na počítači můžete zapnout samostatně.

#### Hlavní funkce

- Skrývá Upgrade a Ask Gemini v záhlaví Gmailu, Disku Google a Dokumentů Google.
- V části Můj disk a ve složkách skrývá Ask Gemini a Suggest file moves na panelu nad seznamem souborů. Tam i na domovské stránce Disku skrývá také akce AI pro vybrané soubory a Catch up v řádcích souborů.
- Skrývá nabídku Gemini v Dokumentech a Tabulkách a také Analyze with Gemini v místní nabídce rozsahu v Tabulkách.
- Chcete-li skrýt Upgrade v Kalendáři Google, zvolte v nabídce rozšíření „Zapnout v Kalendáři Google“.
- Jedno zaškrtávací políčko skryje Ask YouTube vedle vyhledávacího pole i Ask pod videi. Po zrušení zaškrtnutí se obě tlačítka vrátí na původní místo a oprávnění k přístupu na YouTube zůstane platné.
- Změny se projeví v otevřených kartách podporovaných webů bez opětovného načtení. Rozhraní je k dispozici ve 40 jazycích.

#### Když Google něco změní

Rozšíření skryje tlačítko jen tehdy, když ho bezpečně rozpozná. Pokud se po změně webu tlačítko znovu objeví, vyberte v nabídce rozšíření „Nahlásit problém“.

#### Oprávnění

- Úložiště — na zařízení uchovává nastavení, stav oznámení a údaje potřebné k opakování neúspěšné operace.
- Spouštění skriptů — použije rozšíření na karty podporovaných webů, které jsou otevřené už v okamžiku instalace nebo udělení přístupu.
- Přístup k mail.google.com, drive.google.com a docs.google.com — je potřeba ke skrytí tlačítek na těchto webech.
- Přístup k calendar.google.com (volitelný) — rozšíření o něj požádá při výběru „Zapnout v Kalendáři Google“. Vypnutím volby přístup odeberete.
- Přístup k www.youtube.com (volitelný) — rozšíření o něj požádá při zaškrtnutí „Ask YouTube“. Oprávnění můžete odebrat v nastavení rozšíření v prohlížeči.

#### Soukromí

Rozšíření nevyžaduje účet, neshromažďuje data, nepoužívá analytické nástroje a neodesílá síťové požadavky. Nastavení a další provozní údaje zůstávají v prohlížeči.

Zásady ochrany soukromí — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Zdarma a s otevřeným zdrojovým kódem — https://github.com/maximtop/hide-gmail-upgrade-button

Rozšíření je nezávislé na společnosti Google.

================================================================================

## Slovak (sk)

Vyberte si, ktoré tlačidlá chcete skryť v Gmaile, na Disku Google a v Dokumentoch Google. Podporu Kalendára Google a YouTube v počítači môžete zapnúť samostatne.

#### Hlavné funkcie

- Skrýva Upgrade a Ask Gemini v hlavičke Gmailu, Disku Google a Dokumentov Google.
- V časti Môj disk a v priečinkoch skrýva Ask Gemini a Suggest file moves na paneli nad zoznamom súborov. Tam a na domovskej stránke Disku skrýva aj akcie AI pre vybrané súbory a Catch up v riadkoch súborov.
- Skrýva ponuku Gemini v Dokumentoch a Tabuľkách a tiež Analyze with Gemini v kontextovej ponuke rozsahu v Tabuľkách.
- Ak chcete skryť Upgrade v Kalendári Google, v okne rozšírenia vyberte „Zapnúť v Kalendári Google“.
- Jedno začiarkavacie políčko skryje Ask YouTube vedľa vyhľadávacieho poľa aj Ask pod videami. Po zrušení začiarknutia sa obe tlačidlá vrátia na pôvodné miesto a povolenie prístupu k YouTube zostane platné.
- Zmeny sa prejavia v otvorených kartách podporovaných webov bez opätovného načítania. Rozhranie je dostupné v 40 jazykoch.

#### Keď Google niečo zmení

Rozšírenie skryje tlačidlo, len keď ho dokáže spoľahlivo rozpoznať. Ak sa tlačidlo po zmene webu znova zobrazí, v okne rozšírenia vyberte „Nahlásiť problém“.

#### Oprávnenia

- Úložisko — uchováva na zariadení nastavenia, stav oznámenia a údaje potrebné na zopakovanie neúspešnej operácie.
- Skripty — použijú rozšírenie na karty podporovaných webov, ktoré sú otvorené v čase inštalácie alebo udelenia prístupu.
- Prístup k mail.google.com, drive.google.com a docs.google.com — umožňuje skryť tlačidlá na týchto weboch.
- Prístup k calendar.google.com (voliteľný) — rozšírenie oň požiada pri výbere možnosti „Zapnúť v Kalendári Google“. Po vypnutí tejto možnosti sa prístup odoberie.
- Prístup k www.youtube.com (voliteľný) — rozšírenie oň požiada pri začiarknutí možnosti „Ask YouTube“. Povolenie môžete odobrať v nastaveniach rozšírenia v prehliadači.

#### Súkromie

Rozšírenie nevyžaduje účet, nezhromažďuje údaje, nepoužíva analytické nástroje a neposiela sieťové požiadavky. Nastavenia a ďalšie prevádzkové údaje zostávajú v prehliadači.

Pravidlá ochrany súkromia — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Bezplatné rozšírenie s otvoreným zdrojovým kódom — https://github.com/maximtop/hide-gmail-upgrade-button

Rozšírenie je nezávislé od spoločnosti Google.

================================================================================

## Hungarian (hu)

Válassza ki, mely gombokat szeretné elrejteni a Gmailben, a Google Drive-ban és a Google Dokumentumokban. A Google Naptár és a YouTube asztali webhelyének támogatása külön kapcsolható be.

#### Fő funkciók

- Elrejti az Upgrade és az Ask Gemini gombot a Gmail, a Google Drive és a Google Dokumentumok fejlécében.
- A Saját meghajtón és a mappákban elrejti az Ask Gemini és a Suggest file moves gombot a fájllista feletti eszköztáron. Ezeken a helyeken és a Drive kezdőlapján elrejti a kijelölt fájlok MI-műveleteit és a fájlsorok Catch up gombját is.
- Elrejti a Gemini menüt a Dokumentumokban és a Táblázatokban, valamint az Analyze with Gemini parancsot a tartományok helyi menüjében a Táblázatokban.
- A Google Naptár Upgrade gombjának elrejtéséhez válassza a „Bekapcsolás a Google Naptárban” lehetőséget a bővítmény ablakában.
- Egy jelölőnégyzet rejti el az Ask YouTube gombot a keresőmező mellett és az Ask gombot a videók alatt. A jelölés törlésekor mindkét gomb visszakerül a helyére, a YouTube-hozzáférés pedig megmarad.
- A módosítások az oldal újratöltése nélkül érvényesülnek a támogatott webhelyek megnyitott lapjain. A felület 40 nyelven érhető el.

#### Amikor a Google módosítja a felületet

A bővítmény csak akkor rejt el egy gombot, ha biztosan azonosítani tudja. Ha egy webhely módosítása után újra megjelenik egy gomb, válassza a „Probléma jelentése” hivatkozást a bővítmény ablakában.

#### Engedélyek

- Tárhely — az eszközön tárolja a beállításokat, az értesítés állapotát és a sikertelen műveletek megismétléséhez szükséges adatokat.
- Szkriptek futtatása — működésbe hozza a bővítményt azokon a támogatott lapokon is, amelyek a telepítéskor vagy a hozzáférés megadásakor már nyitva vannak.
- Hozzáférés a mail.google.com, drive.google.com és docs.google.com címhez — ez teszi lehetővé a gombok elrejtését ezeken a webhelyeken.
- Hozzáférés a calendar.google.com címhez (opcionális) — a bővítmény a „Bekapcsolás a Google Naptárban” lehetőség kiválasztásakor kér hozzáférést. A lehetőség kikapcsolásakor a hozzáférés megszűnik.
- Hozzáférés a www.youtube.com címhez (opcionális) — a bővítmény az „Ask YouTube” bejelölésekor kér hozzáférést. Az engedélyt a böngésző bővítménybeállításaiban vonhatja vissza.

#### Adatvédelem

A bővítményhez nem kell fiók. Nem gyűjt adatokat, nem használ elemzőeszközöket és nem küld hálózati kéréseket. A beállítások és az egyéb működési adatok a böngészőben maradnak.

Adatvédelmi szabályzat — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Ingyenes, nyílt forráskódú bővítmény — https://github.com/maximtop/hide-gmail-upgrade-button

A bővítmény független a Google-tól.

================================================================================

## Romanian (ro)

Alege ce butoane să ascunzi în Gmail, Google Drive și Google Docs. Poți activa separat suportul pentru Google Calendar și YouTube pe computer.

#### Funcții principale

- Ascunde Upgrade și Ask Gemini din antetul Gmail, Google Drive și Google Docs.
- În Contul meu Drive și în dosare, ascunde Ask Gemini și Suggest file moves din bara de deasupra listei de fișiere. Acolo și pe pagina principală din Drive, ascunde și acțiunile AI pentru fișierele selectate și Catch up din rândurile de fișiere.
- Ascunde meniul Gemini din Documente și Foi de calcul, precum și Analyze with Gemini din meniul contextual al unui interval din Foi de calcul.
- Pentru a ascunde Upgrade în Google Calendar, alege „Activează în Google Calendar” în fereastra extensiei.
- O singură casetă ascunde Ask YouTube de lângă câmpul de căutare și Ask de sub videoclipuri. Când o debifezi, ambele butoane revin la locul lor, iar permisiunea de acces la YouTube rămâne activă.
- Modificările se aplică în filele deja deschise pe site-urile acceptate, fără reîncărcare. Interfața este disponibilă în 40 de limbi.

#### Când Google schimbă ceva

Extensia ascunde un buton numai când îl poate identifica fără echivoc. Dacă un buton reapare după o modificare a site-ului, folosește „Raportează o problemă” din fereastra extensiei.

#### Permisiuni

- Stocare — păstrează pe dispozitiv setările, starea anunțului și informațiile necesare pentru a reîncerca o operațiune nereușită.
- Executarea de scripturi — aplică extensia în filele site-urilor acceptate, deschise deja la instalare sau în momentul în care acorzi accesul.
- Acces la mail.google.com, drive.google.com și docs.google.com — necesar pentru a ascunde butoanele pe aceste site-uri.
- Acces la calendar.google.com (opțional) — este cerut când alegi „Activează în Google Calendar” și retras când dezactivezi opțiunea.
- Acces la www.youtube.com (opțional) — este cerut când bifezi „Ask YouTube”. Poți revoca permisiunea din setările extensiei din browser.

#### Confidențialitate

Extensia nu cere un cont, nu colectează date, nu folosește instrumente de analiză și nu trimite solicitări prin rețea. Setările și celelalte date necesare funcționării rămân în browser.

Politica de confidențialitate — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Gratuită și cu sursă deschisă — https://github.com/maximtop/hide-gmail-upgrade-button

Extensia este independentă de Google.

================================================================================

## Bulgarian (bg)

Изберете кои бутони да скриете в Gmail, Google Диск и Google Документи. Можете да включите отделно поддръжката за Google Календар и за YouTube на компютър.

#### Основни функции

- Скрива Upgrade и Ask Gemini в горната част на Gmail, Google Диск и Google Документи.
- В „Моят диск“ и в папките скрива Ask Gemini и Suggest file moves от лентата над списъка с файлове. Там и на началната страница на Диск скрива и действията с ИИ за избрани файлове, както и Catch up в редовете с файлове.
- Скрива менюто Gemini в Документи и Таблици, както и Analyze with Gemini в контекстното меню на диапазон в Таблици.
- За да скриете Upgrade в Google Календар, изберете „Включване в Google Календар“ в прозореца на разширението.
- Една отметка скрива Ask YouTube до полето за търсене и Ask под видеоклиповете. Когато я махнете, двата бутона се връщат на местата си, а разрешението за достъп до YouTube се запазва.
- Промените се прилагат в отворените раздели на поддържаните сайтове без презареждане. Интерфейсът е достъпен на 40 езика.

#### Когато Google промени интерфейса

Разширението скрива бутон само ако може да го разпознае със сигурност. Ако след промяна на сайта някой бутон се появи отново, изберете „Съобщете за проблем“ в прозореца на разширението.

#### Разрешения

- Хранилище — пази на устройството настройките, състоянието на известието и информацията, необходима за повторен опит при неуспешна операция.
- Изпълнение на скриптове — прилага разширението в разделите на поддържаните сайтове, които вече са отворени при инсталиране или даване на достъп.
- Достъп до mail.google.com, drive.google.com и docs.google.com — необходим за скриване на бутоните в тези сайтове.
- Достъп до calendar.google.com (незадължителен) — иска се, когато изберете „Включване в Google Календар“, и се отнема, когато изключите опцията.
- Достъп до www.youtube.com (незадължителен) — иска се, когато отметнете „Ask YouTube“. Можете да отнемете разрешението от настройките на разширението в браузъра.

#### Поверителност

Разширението не изисква акаунт, не събира данни, не използва инструменти за анализ и не изпраща мрежови заявки. Настройките и останалите данни, необходими за работата му, остават в браузъра.

Политика за поверителност — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Безплатно и с отворен код — https://github.com/maximtop/hide-gmail-upgrade-button

Разширението е независимо от Google.

================================================================================

## Greek (el)

Επιλέξτε ποια κουμπιά θέλετε να κρύψετε στο Gmail, στο Google Drive και στα Google Docs. Μπορείτε να ενεργοποιήσετε ξεχωριστά την υποστήριξη για το Ημερολόγιο Google και για το YouTube σε υπολογιστή.

#### Κύριες λειτουργίες

- Κρύβει τα κουμπιά Upgrade και Ask Gemini στο επάνω μέρος του Gmail, του Google Drive και των Google Docs.
- Στο Drive μου και στους φακέλους, κρύβει τα Ask Gemini και Suggest file moves από τη γραμμή εργαλείων πάνω από τη λίστα αρχείων. Εκεί και στην αρχική σελίδα του Drive, κρύβει επίσης τις ενέργειες AI για επιλεγμένα αρχεία και το Catch up στις γραμμές αρχείων.
- Κρύβει το μενού Gemini στα Έγγραφα και στα Υπολογιστικά φύλλα, καθώς και το Analyze with Gemini στο μενού περιβάλλοντος μιας περιοχής κελιών στα Υπολογιστικά φύλλα.
- Για να κρύψετε το Upgrade στο Ημερολόγιο Google, επιλέξτε «Ενεργοποίηση στο Ημερολόγιο Google» στο παράθυρο της επέκτασης.
- Ένα πλαίσιο επιλογής κρύβει το Ask YouTube δίπλα στο πεδίο αναζήτησης και το Ask κάτω από τα βίντεο. Αν καταργήσετε την επιλογή, και τα δύο κουμπιά επανέρχονται στην αρχική τους θέση και η άδεια πρόσβασης στο YouTube παραμένει ενεργή.
- Οι αλλαγές εφαρμόζονται στις ανοιχτές καρτέλες των υποστηριζόμενων ιστοτόπων χωρίς επαναφόρτωση. Το περιβάλλον είναι διαθέσιμο σε 40 γλώσσες.

#### Όταν η Google αλλάζει το περιβάλλον ενός ιστοτόπου

Η επέκταση κρύβει ένα κουμπί μόνο όταν μπορεί να το αναγνωρίσει με βεβαιότητα. Αν κάποιο κουμπί επανεμφανιστεί μετά από αλλαγή στον ιστότοπο, επιλέξτε «Αναφορά προβλήματος» στο παράθυρο της επέκτασης.

#### Άδειες

- Αποθήκευση — διατηρεί στη συσκευή σας τις ρυθμίσεις, την κατάσταση της ειδοποίησης και τις πληροφορίες που χρειάζονται για την επανάληψη μιας αποτυχημένης ενέργειας.
- Εκτέλεση σεναρίων — ενεργοποιεί την επέκταση στις καρτέλες των υποστηριζόμενων ιστοτόπων που είναι ήδη ανοιχτές κατά την εγκατάσταση ή όταν παραχωρείτε την πρόσβαση.
- Πρόσβαση σε mail.google.com, drive.google.com και docs.google.com — απαραίτητη για την απόκρυψη κουμπιών σε αυτούς τους ιστοτόπους.
- Πρόσβαση στο calendar.google.com (προαιρετική) — ζητείται όταν επιλέγετε «Ενεργοποίηση στο Ημερολόγιο Google» και ανακαλείται όταν απενεργοποιείτε την επιλογή.
- Πρόσβαση στο www.youtube.com (προαιρετική) — ζητείται όταν επιλέγετε «Ask YouTube». Μπορείτε να ανακαλέσετε την άδεια από τις ρυθμίσεις της επέκτασης στο πρόγραμμα περιήγησης.

#### Απόρρητο

Η επέκταση δεν απαιτεί λογαριασμό, δεν συλλέγει δεδομένα, δεν χρησιμοποιεί εργαλεία ανάλυσης και δεν στέλνει αιτήματα δικτύου. Οι ρυθμίσεις και τα υπόλοιπα δεδομένα που χρειάζεται για να λειτουργήσει παραμένουν στο πρόγραμμα περιήγησης.

Πολιτική απορρήτου — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Δωρεάν και ανοιχτού κώδικα — https://github.com/maximtop/hide-gmail-upgrade-button

Η επέκταση είναι ανεξάρτητη από την Google.

================================================================================

## Ukrainian (uk)

Виберіть, які кнопки приховати в Gmail, на Google Диску та в Google Документах. Підтримку Google Календаря та YouTube на комп’ютері можна ввімкнути окремо.

#### Основні можливості

- Приховує Upgrade та Ask Gemini у верхній частині Gmail, Google Диска й Google Документів.
- У «Моєму диску» та папках приховує Ask Gemini та Suggest file moves на панелі над списком файлів. Там і на головній сторінці Диска приховує також дії ШІ для вибраних файлів і Catch up у рядках файлів.
- Приховує меню Gemini в Документах і Таблицях, а також Analyze with Gemini в контекстному меню діапазону в Таблицях.
- Щоб приховати Upgrade в Google Календарі, виберіть «Увімкнути в Google Календарі» у вікні розширення.
- Один прапорець приховує Ask YouTube поруч із полем пошуку й Ask під відео. Якщо зняти прапорець, обидві кнопки повернуться на свої місця, а дозвіл на доступ до YouTube залишиться чинним.
- Зміни одразу діють у відкритих вкладках підтримуваних сайтів без перезавантаження. Інтерфейс доступний 40 мовами.

#### Коли Google змінює інтерфейс

Розширення приховує кнопку, лише якщо може її точно розпізнати. Якщо після зміни сайту кнопка з’явилася знову, виберіть «Повідомити про проблему» у вікні розширення.

#### Дозволи

- Сховище — зберігає на пристрої налаштування, стан повідомлення й відомості, необхідні для повторення невдалої дії.
- Виконання скриптів — застосовує розширення до вкладок підтримуваних сайтів, які вже відкриті на момент встановлення або надання доступу.
- Доступ до mail.google.com, drive.google.com і docs.google.com — потрібен для приховування кнопок на цих сайтах.
- Доступ до calendar.google.com (необов’язковий) — розширення запитує його, коли ви вибираєте «Увімкнути в Google Календарі». Якщо вимкнути цей параметр, дозвіл буде відкликано.
- Доступ до www.youtube.com (необов’язковий) — розширення запитує його, коли ви позначаєте «Ask YouTube». Дозвіл можна відкликати в налаштуваннях розширення у браузері.

#### Приватність

Розширення не вимагає облікового запису, не збирає даних, не використовує аналітичних інструментів і не надсилає мережевих запитів. Налаштування й інші дані, потрібні для роботи розширення, залишаються в браузері.

Політика конфіденційності — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Безкоштовне розширення з відкритим кодом — https://github.com/maximtop/hide-gmail-upgrade-button

Це розширення незалежне від Google.

================================================================================

## Croatian (hr)

Odaberite gumbe koje želite sakriti u Gmailu, Google Driveu i Google dokumentima. Podršku za Google kalendar i YouTube na računalu možete uključiti zasebno.

#### Glavne značajke

- Skriva Upgrade i Ask Gemini u zaglavlju Gmaila, Google Drivea i Google dokumenata.
- Na Mojem disku i u mapama skriva Ask Gemini i Suggest file moves s alatne trake iznad popisa datoteka. Ondje i na početnoj stranici Drivea skriva i radnje umjetne inteligencije za odabrane datoteke te Catch up u recima datoteka.
- Skriva izbornik Gemini u Dokumentima i Tablicama te Analyze with Gemini u kontekstnom izborniku raspona u Tablicama.
- Kako biste sakrili Upgrade u Google kalendaru, u prozoru proširenja odaberite „Uključi u Google kalendaru”.
- Jedan potvrdni okvir skriva Ask YouTube pokraj polja za pretraživanje i Ask ispod videozapisa. Kada poništite odabir, oba se gumba vraćaju na izvorno mjesto, a dopuštenje za pristup YouTubeu ostaje na snazi.
- Promjene se primjenjuju na otvorene kartice podržanih web-mjesta bez ponovnog učitavanja. Sučelje je dostupno na 40 jezika.

#### Kad Google promijeni sučelje

Proširenje skriva gumb samo kad ga može pouzdano prepoznati. Ako se gumb ponovno pojavi nakon promjene web-mjesta, u prozoru proširenja odaberite „Prijavi problem”.

#### Dopuštenja

- Pohrana — na uređaju čuva postavke, stanje obavijesti i podatke potrebne za ponavljanje neuspjele radnje.
- Izvršavanje skripti — primjenjuje proširenje na kartice podržanih web-mjesta koje su već otvorene pri instalaciji ili odobravanju pristupa.
- Pristup adresama mail.google.com, drive.google.com i docs.google.com — potreban za skrivanje gumba na tim web-mjestima.
- Pristup adresi calendar.google.com (neobavezan) — traži se kada odaberete „Uključi u Google kalendaru”, a ukida se kada isključite tu mogućnost.
- Pristup adresi www.youtube.com (neobavezan) — traži se kada označite „Ask YouTube”. Dopuštenje možete opozvati u postavkama proširenja u pregledniku.

#### Privatnost

Proširenje ne zahtijeva račun, ne prikuplja podatke, ne koristi analitičke alate i ne šalje mrežne zahtjeve. Postavke i ostali podaci potrebni za rad proširenja ostaju u pregledniku.

Pravila privatnosti — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Besplatno proširenje otvorenog koda — https://github.com/maximtop/hide-gmail-upgrade-button

Proširenje je neovisno o Googleu.

================================================================================

## Slovenian (sl)

Razširitev skrije izbrane gumbe v Googlovih storitvah. Sosednji elementi zapolnijo sproščeni prostor. Nastavitve spremenite v pojavnem oknu, spremembe pa v odprtih zavihkih začnejo veljati brez ponovnega nalaganja.

#### Glavne funkcije

- Skrije gumba Upgrade in Ask Gemini v Gmailu, Googlovem Drivu in Googlovih Dokumentih.
- V Mojem disku in mapah skrije predloga Ask Gemini in Suggest file moves v orodni vrstici. Tam in na domači strani Driva skrije tudi dejanja z umetno inteligenco za izbrane datoteke in Catch up v vrsticah datotek.
- Skrije meni Gemini v Dokumentih in Preglednicah ter Analyze with Gemini v kontekstnem meniju obsega v Preglednicah.
- Za skrivanje gumba Upgrade v Google Koledarju v pojavnem oknu izberite »Vklopi v Google Koledarju«.
- V YouTubu za računalnike ena možnost skrije gumb Ask YouTube ob iskalnem polju in gumb Ask pod videoposnetki. Če odstranite kljukico, se oba gumba znova prikažeta, dovoljenje pa ostane veljavno. Odvzamete ga lahko v nastavitvah brskalnika.
- Vmesnik je na voljo v 40 jezikih.

#### Ko Google spremeni vmesnik

Če se gumb znova pojavi, ga razširitev po spremembi vmesnika morda ne prepozna več. Težavo lahko prijavite prek povezave v pojavnem oknu.

#### Dovoljenja

- Shramba — v brskalniku hrani vaše nastavitve, čas prvega prikaza obvestila in podatke za ponovni poskus, če nastavitev ni bilo mogoče shraniti.
- Skripti — uporabijo nastavitve tudi v zavihkih, ki so že odprti, ko razširitev dobi dostop.
- Dostop do mail.google.com, drive.google.com in docs.google.com — za skrivanje gumbov na teh spletnih mestih.
- Dostop do calendar.google.com (neobvezen) — zahteva se ob vklopu možnosti »Vklopi v Google Koledarju« in se ob izklopu odvzame.
- Dostop do www.youtube.com (neobvezen) — zahteva se, ko prvič omogočite skrivanje na YouTubu.

#### Zasebnost

Razširitev ne zahteva računa, ne zbira podatkov, ne uporablja analitike in ne pošilja omrežnih zahtev. Podatki v shrambi ostanejo v vašem brskalniku.

Pravilnik o zasebnosti — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Brezplačno in odprtokodno — https://github.com/maximtop/hide-gmail-upgrade-button

Razširitev je neodvisna in je Google ne podpira ali sponzorira.

================================================================================

## Serbian (sr)

Проширење скрива изабрану дугмад у Google услугама. Суседни елементи попуњавају ослобођени простор. Подешавања мењате у искачућем прозору, а измене се одмах виде у отвореним картицама, без поновног учитавања.

#### Главне функције

- Скрива дугмад Upgrade и Ask Gemini у Gmail-у, Google диску и Google документима.
- На Мом диску и у директоријумима скрива предлоге Ask Gemini и Suggest file moves на траци са алаткама. Тамо и на почетној страници Диска скрива и радње вештачке интелигенције за изабране датотеке и Catch up у редовима датотека.
- Скрива мени Gemini у Документима и Табелама, као и Analyze with Gemini у контекстуалном менију опсега у Табелама.
- Да сакријете и дугме Upgrade у Google календару, изаберите „Укључи у Google календару” у искачућем прозору.
- На рачунарској верзији YouTube-а једна опција скрива дугме Ask YouTube поред поља за претрагу и дугме Ask испод видео снимака. Када опозовете избор, оба дугмета се враћају, а дозвола остаје. Дозволу можете да опозовете у подешавањима прегледача.
- Интерфејс је доступан на 40 језика.

#### Када Google промени интерфејс

Ако се неко дугме поново појави, проширење га можда више не препознаје после измене интерфејса. Проблем можете да пријавите преко везе у искачућем прозору.

#### Дозволе

- Складиште — у прегледачу чува подешавања, време првог приказивања обавештења и податке за поновни покушај чувања ако претходни није успео.
- Скрипте — примењују подешавања и на картице које су већ отворене када проширење добије приступ.
- Приступ сајтовима mail.google.com, drive.google.com и docs.google.com — за скривање дугмади на тим сајтовима.
- Приступ сајту calendar.google.com (опционо) — тражи се када укључите „Укључи у Google календару” и укида се када искључите ту опцију.
- Приступ сајту www.youtube.com (опционо) — тражи се кад први пут укључите скривање на YouTube-у.

#### Приватност

Проширење не захтева налог, не прикупља податке, не користи аналитику и не шаље мрежне захтеве. Сачувани подаци остају у вашем прегледачу.

Политика приватности — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Бесплатно и отвореног кода — https://github.com/maximtop/hide-gmail-upgrade-button

Проширење је независно. Google га не подржава нити спонзорише.

================================================================================

## Lithuanian (lt)

Plėtinys paslepia pasirinktus „Google“ paslaugų mygtukus. Greta esantys elementai užpildo atsilaisvinusią vietą. Nustatymus galite keisti iškylančiajame lange. Pakeitimai taikomi jau atidarytuose skirtukuose, jų iš naujo įkelti nereikia.

#### Pagrindinės funkcijos

- Paslepia mygtukus „Upgrade“ ir „Ask Gemini“ paslaugose „Gmail“, „Google“ diske ir „Google“ dokumentuose.
- Mano disko ir aplankų įrankių juostoje paslepia pasiūlymus „Ask Gemini“ ir „Suggest file moves“. Ten ir Disko pagrindiniame puslapyje taip pat paslepia pasirinktų failų DI veiksmus ir „Catch up“ failų eilutėse.
- Paslepia meniu „Gemini“ Dokumentuose ir Skaičiuoklėse, taip pat „Analyze with Gemini“ diapazono kontekstiniame meniu Skaičiuoklėse.
- Norėdami paslėpti „Upgrade“ mygtuką „Google“ kalendoriuje, iškylančiajame lange pasirinkite «Įgalinti „Google“ kalendoriuje».
- Kompiuteriams skirtoje „YouTube“ svetainėje viena parinktis paslepia „Ask YouTube“ šalia paieškos laukelio ir „Ask“ po vaizdo įrašais. Atžymėjus parinktį abu mygtukai vėl rodomi, o leidimas lieka galioti. Leidimą galite atšaukti naršyklės nustatymuose.
- Sąsaja išversta į 40 kalbų.

#### Kai „Google“ pakeičia sąsają

Jei mygtukas vėl rodomas, po sąsajos pakeitimo plėtinys gali jo nebeatpažinti. Apie problemą galite pranešti spustelėję nuorodą iškylančiajame lange.

#### Leidimai

- Saugykla — naršyklėje išsaugo nustatymus, pirmojo pranešimo rodymo laiką ir informaciją, reikalingą pakartoti nepavykusį nustatymų išsaugojimą.
- Scenarijai — pritaiko nustatymus ir skirtukuose, kurie jau buvo atverti suteikiant plėtiniui prieigą.
- Prieiga prie mail.google.com, drive.google.com ir docs.google.com — reikalinga mygtukams šiose svetainėse slėpti.
- Prieiga prie calendar.google.com (neprivaloma) — prašoma įjungus parinktį «Įgalinti „Google“ kalendoriuje», o ją išjungus leidimas atšaukiamas.
- Prieiga prie www.youtube.com (neprivaloma) — prašoma pirmą kartą įjungus „YouTube“ mygtukų slėpimą.

#### Privatumas

Paskyros nereikia. Plėtinys nerenka duomenų, nenaudoja analizės priemonių ir nesiunčia tinklo užklausų. Išsaugoti duomenys lieka jūsų naršyklėje.

Privatumo politika — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Nemokamas, atvirojo kodo plėtinys — https://github.com/maximtop/hide-gmail-upgrade-button

Tai nepriklausomas plėtinys. „Google“ jo nepatvirtino ir neremia.

================================================================================

## Turkish (tr)

Uzantı, Google hizmetlerinde seçtiğiniz düğmeleri gizler. Yanındaki öğeler boşalan alanı doldurur. Açılır pencereden yaptığınız değişiklikler, sayfayı yenilemeden açık sekmelere uygulanır.

#### Başlıca özellikler

- Gmail, Google Drive ve Google Dokümanlar’daki Upgrade ve Ask Gemini düğmelerini gizler.
- Drive’ım ve klasörlerin araç çubuğundaki Ask Gemini ve Suggest file moves önerilerini gizler. Bu konumlarda ve Drive ana sayfasında, seçili dosyalara yönelik yapay zeka işlemlerini ve dosya satırlarındaki Catch up düğmesini de gizler.
- Dokümanlar ve E-Tablolar’daki Gemini menüsünü ve E-Tablolar’da aralığın sağ tıklama menüsündeki Analyze with Gemini komutunu gizler.
- Google Takvim’deki Upgrade düğmesini gizlemek için açılır penceredeki “Google Takvim’de etkinleştir” seçeneğini açın.
- YouTube’un masaüstü sitesinde tek seçenek arama kutusunun yanındaki Ask YouTube düğmesini ve videoların altındaki Ask düğmesini gizler. İşareti kaldırınca iki düğme de geri gelir, ancak izin kalır. İzni tarayıcınızın ayarlarından kaldırabilirsiniz.
- Arayüz 40 dilde kullanılabilir.

#### Google arayüzü değiştiğinde

Bir düğme yeniden görünüyorsa uzantı, arayüz değişikliğinden sonra düğmeyi tanıyamıyor olabilir. Açılır penceredeki bağlantıyı kullanarak sorunu bildirebilirsiniz.

#### İzinler

- Depolama — ayarlarınızı, duyurunun ilk gösterildiği zamanı ve başarısız bir kaydetme işlemini yeniden denemek için gereken bilgileri tarayıcınızda saklar.
- Komut dosyaları — ayarları, erişim verildiğinde açık olan desteklenen sekmelere de uygular.
- mail.google.com, drive.google.com ve docs.google.com erişimi — bu sitelerdeki düğmeleri gizlemek için gereklidir.
- calendar.google.com erişimi (isteğe bağlı) — “Google Takvim’de etkinleştir” seçeneğini açınca istenir, kapatınca kaldırılır.
- www.youtube.com erişimi (isteğe bağlı) — YouTube’da gizlemeyi ilk kez açtığınızda istenir.

#### Gizlilik

Hesap gerekmez. Uzantı veri toplamaz, analiz araçları kullanmaz ve ağ isteği göndermez. Saklanan bilgiler tarayıcınızda kalır.

Gizlilik politikası — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Ücretsiz ve açık kaynak — https://github.com/maximtop/hide-gmail-upgrade-button

Bu bağımsız uzantı Google tarafından onaylanmaz veya desteklenmez.

================================================================================

## Arabic (ar)

تخفي هذه الإضافة الأزرار التي تختارها في خدمات Google، وتتحرك العناصر المجاورة لملء الفراغ. يمكنك تغيير الخيارات من نافذة الإضافة، وتسري التغييرات في علامات التبويب المفتوحة دون إعادة تحميلها.

#### الميزات الرئيسية

- تخفي زرّي Upgrade وAsk Gemini في Gmail وGoogle Drive وGoogle Docs.
- تخفي اقتراحَي Ask Gemini وSuggest file moves في شريط أدوات «ملفاتي» والمجلدات. وتخفي هناك وفي الصفحة الرئيسية في Drive أيضًا إجراءات الذكاء الاصطناعي للملفات المحددة وزر Catch up في صفوف الملفات.
- تخفي قائمة Gemini في المستندات وجداول البيانات، وخيار Analyze with Gemini في قائمة سياق النطاق في جداول البيانات.
- لإخفاء زر Upgrade في تقويم Google، شغّل خيار «التفعيل في تقويم Google» في نافذة الإضافة.
- في موقع YouTube لأجهزة الكمبيوتر، يخفي خيار واحد زر Ask YouTube بجانب حقل البحث وزر Ask أسفل الفيديوهات. عند إلغاء تحديد الخيار، يظهر الزرّان من جديد ويظل إذن الوصول ساريًا. يمكنك إلغاء الإذن من إعدادات المتصفح.
- الواجهة متاحة بـ 40 لغة.

#### عند تغيير واجهة Google

إذا ظهر زر مجددًا بعد تحديث الواجهة، فقد تعجز الإضافة عن التعرّف عليه. يمكنك الإبلاغ عن المشكلة من خلال الرابط الموجود في نافذة الإضافة.

#### الأذونات

- التخزين — يحفظ في متصفحك الإعدادات ووقت ظهور الإعلان أول مرة والمعلومات اللازمة لإعادة محاولة حفظ الإعداد إذا تعذّر حفظه.
- البرمجة النصية — تطبّق الإعدادات أيضًا في علامات التبويب التي كانت مفتوحة عند منح الإضافة حق الوصول.
- الوصول إلى mail.google.com وdrive.google.com وdocs.google.com — لإخفاء الأزرار في هذه المواقع.
- الوصول إلى calendar.google.com (اختياري) — يُطلب عند تشغيل «التفعيل في تقويم Google» ويُلغى عند إيقافه.
- الوصول إلى www.youtube.com (اختياري) — يُطلب عند تفعيل إخفاء الأزرار في YouTube للمرة الأولى.

#### الخصوصية

لا يلزم إنشاء حساب. لا تجمع الإضافة البيانات، ولا تستخدم التحليلات، ولا ترسل طلبات عبر الشبكة. تظل المعلومات المحفوظة في متصفحك.

سياسة الخصوصية — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

مجانية ومفتوحة المصدر — https://github.com/maximtop/hide-gmail-upgrade-button

هذه الإضافة مستقلة ولا تعتمدها Google أو ترعاها.

================================================================================

## Hebrew (he)

התוסף מסתיר כפתורים שבחרתם בשירותי Google, והפריטים הסמוכים ממלאים את המקום שהתפנה. אפשר לשנות את ההגדרות בחלונית התוסף. השינויים חלים גם בכרטיסיות פתוחות, ללא טעינה מחדש.

#### תכונות עיקריות

- מסתיר את הכפתורים Upgrade ו‑Ask Gemini ב‑Gmail, ב‑Google Drive וב‑Google Docs.
- מסתיר את ההצעות Ask Gemini ו‑Suggest file moves בסרגל הכלים של ״האחסון שלי״ ושל תיקיות. שם ובדף הבית של Drive הוא מסתיר גם את פעולות ה‑AI לקבצים שנבחרו ואת Catch up בשורות הקבצים.
- מסתיר את התפריט Gemini ב‑Docs וב‑Sheets ואת Analyze with Gemini בתפריט ההקשר של טווח ב‑Sheets.
- כדי להסתיר את הכפתור Upgrade ביומן Google, הפעילו את ״הפעלה ביומן Google״ בחלונית התוסף.
- באתר YouTube למחשב הגדרה אחת מסתירה את הכפתור Ask YouTube ליד שדה החיפוש ואת הכפתור Ask מתחת לסרטונים. ביטול הסימון מחזיר את שני הכפתורים ומשאיר את הרשאת הגישה בתוקף. אפשר לבטל את ההרשאה בהגדרות הדפדפן.
- הממשק זמין ב‑40 שפות.

#### כשממשק Google משתנה

אם כפתור מופיע שוב לאחר שינוי בממשק, ייתכן שהתוסף כבר לא מזהה אותו. אפשר לדווח על כך דרך הקישור בחלונית התוסף.

#### הרשאות

- אחסון — שומר בדפדפן את ההגדרות, את מועד ההצגה הראשון של ההודעה ואת המידע הדרוש לניסיון חוזר אם שמירת הגדרה נכשלה.
- הפעלת סקריפטים — מחילה את ההגדרות גם בכרטיסיות שהיו פתוחות בעת מתן הגישה.
- גישה אל mail.google.com, drive.google.com ו‑docs.google.com — דרושה כדי להסתיר כפתורים באתרים האלה.
- גישה אל calendar.google.com (אופציונלית) — מתבקשת כשמפעילים את ״הפעלה ביומן Google״ ומבוטלת כשמכבים את האפשרות.
- גישה אל www.youtube.com (אופציונלית) — מתבקשת כשמפעילים את ההסתרה ב‑YouTube בפעם הראשונה.

#### פרטיות

אין צורך בחשבון. התוסף לא אוסף נתונים, לא משתמש בכלי ניתוח ולא שולח בקשות רשת. המידע שנשמר נשאר בדפדפן שלכם.

מדיניות פרטיות — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

חינמי ובקוד פתוח — https://github.com/maximtop/hide-gmail-upgrade-button

זהו תוסף עצמאי. Google אינה מאשרת או מממנת אותו.

================================================================================

## Persian (fa)

این افزونه دکمه‌هایی را که در سرویس‌های Google انتخاب می‌کنید پنهان می‌کند و عناصر کناری جای خالی را پر می‌کنند. تنظیمات را در پنجرهٔ افزونه تغییر دهید. تغییرات در برگه‌های باز بدون بارگذاری مجدد اعمال می‌شوند.

#### ویژگی‌های اصلی

- دکمه‌های Upgrade و Ask Gemini را در Gmail، Google Drive و Google Docs پنهان می‌کند.
- پیشنهادهای Ask Gemini و Suggest file moves را در نوار ابزار «درایو من» و پوشه‌ها پنهان می‌کند. در آنجا و در صفحهٔ اصلی Drive، کنش‌های هوش مصنوعی برای فایل‌های انتخاب‌شده و Catch up در ردیف فایل‌ها را هم پنهان می‌کند.
- منوی Gemini را در سندنگار و کاربرگ‌نگار، و Analyze with Gemini را در منوی راست‌کلیک محدوده در کاربرگ‌نگار پنهان می‌کند.
- برای پنهان کردن دکمهٔ Upgrade در تقویم Google، گزینهٔ «فعال کردن در تقویم Google» را در پنجرهٔ افزونه روشن کنید.
- در نسخهٔ رایانهٔ YouTube، یک گزینه دکمهٔ Ask YouTube کنار کادر جست‌وجو و دکمهٔ Ask زیر ویدیوها را پنهان می‌کند. با برداشتن تیک، هر دو دکمه برمی‌گردند و مجوز دسترسی باقی می‌ماند. برای لغو مجوز به تنظیمات مرورگر بروید.
- رابط کاربری به ۴۰ زبان در دسترس است.

#### وقتی رابط Google تغییر می‌کند

اگر دکمه‌ای دوباره ظاهر شد، ممکن است افزونه پس از تغییر رابط دیگر آن را تشخیص ندهد. می‌توانید مشکل را از طریق پیوند موجود در پنجرهٔ افزونه گزارش دهید.

#### مجوزها

- ذخیره‌سازی — تنظیمات، زمان نخستین نمایش اعلان و اطلاعات لازم برای تلاش دوباره در صورت ناموفق بودن ذخیره را در مرورگر نگه می‌دارد.
- اجرای اسکریپت — تنظیمات را در برگه‌هایی که هنگام دادن دسترسی باز بوده‌اند هم اعمال می‌کند.
- دسترسی به mail.google.com، drive.google.com و docs.google.com — برای پنهان کردن دکمه‌ها در این سایت‌ها.
- دسترسی به calendar.google.com (اختیاری) — با روشن کردن «فعال کردن در تقویم Google» درخواست می‌شود و با خاموش کردن آن لغو می‌شود.
- دسترسی به www.youtube.com (اختیاری) — هنگام فعال کردن پنهان‌سازی دکمه‌ها در YouTube برای اولین بار درخواست می‌شود.

#### حریم خصوصی

به حساب کاربری نیازی نیست. افزونه داده‌ای جمع‌آوری نمی‌کند، ابزار تحلیل به کار نمی‌برد و درخواست شبکه نمی‌فرستد. اطلاعات ذخیره‌شده در مرورگر شما می‌ماند.

سیاست حریم خصوصی — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

رایگان و متن‌باز — https://github.com/maximtop/hide-gmail-upgrade-button

این افزونه مستقل است و Google آن را تأیید یا حمایت مالی نمی‌کند.

================================================================================

## Hindi (hi)

यह एक्सटेंशन Google की सेवाओं में आपके चुने हुए बटन छिपाता है। पास के आइकन खाली जगह भर देते हैं। पॉपअप में सेटिंग बदलें और बदलाव खुले टैब में पेज दोबारा लोड किए बिना लागू हो जाएँगे।

#### मुख्य सुविधाएँ

- Gmail, Google Drive और Google Docs में Upgrade और Ask Gemini बटन छिपाता है।
- मेरी ड्राइव और फ़ोल्डर के टूलबार में Ask Gemini और Suggest file moves सुझाव छिपाता है। वहाँ और Drive के होम पेज पर, चुनी गई फ़ाइलों के लिए एआई वाले विकल्प और फ़ाइलों की सूची की पंक्तियों में Catch up भी छिपाता है।
- Docs और Sheets में Gemini मेन्यू छिपाता है। Sheets में रेंज के राइट-क्लिक मेन्यू में Analyze with Gemini विकल्प भी छिपाता है।
- Google Calendar में Upgrade बटन छिपाने के लिए पॉपअप में «Google Calendar में चालू करें» विकल्प चुनें।
- कंप्यूटर पर YouTube की साइट में एक ही विकल्प से खोज बॉक्स के पास का Ask YouTube बटन और वीडियो के नीचे का Ask बटन छिपता है। सही का निशान हटाने पर दोनों बटन फिर दिखते हैं और ऐक्सेस की अनुमति बनी रहती है। अनुमति ब्राउज़र की सेटिंग से हटा सकते हैं।
- इंटरफ़ेस 40 भाषाओं में उपलब्ध है।

#### Google का इंटरफ़ेस बदलने पर

अगर कोई बटन फिर दिखने लगे, तो संभव है कि इंटरफ़ेस बदलने के बाद एक्सटेंशन उसे पहचान न पाए। पॉपअप में दिए गए लिंक से समस्या की रिपोर्ट करें।

#### अनुमतियाँ

- स्टोरेज — सेटिंग, सूचना पहली बार दिखने का समय और सेटिंग सहेजने में दिक्कत आने पर दोबारा कोशिश के लिए ज़रूरी जानकारी ब्राउज़र में रखता है।
- स्क्रिप्टिंग — अनुमति मिलने के समय जो टैब पहले से खुले थे, उन पर भी सेटिंग लागू करता है।
- mail.google.com, drive.google.com और docs.google.com का ऐक्सेस — इन साइटों पर बटन छिपाने के लिए।
- calendar.google.com का ऐक्सेस (वैकल्पिक) — «Google Calendar में चालू करें» विकल्प चालू करने पर अनुमति माँगी जाती है और इसे बंद करने पर अनुमति हट जाती है।
- www.youtube.com का ऐक्सेस (वैकल्पिक) — YouTube में बटन छिपाने की सुविधा पहली बार चालू करने पर अनुमति माँगी जाती है।

#### गोपनीयता

किसी खाते की ज़रूरत नहीं है। एक्सटेंशन डेटा इकट्ठा नहीं करता, ऐनलिटिक्स का इस्तेमाल नहीं करता और नेटवर्क अनुरोध नहीं भेजता। सहेजी गई जानकारी आपके ब्राउज़र में रहती है।

गोपनीयता नीति — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

मुफ़्त और ओपन सोर्स — https://github.com/maximtop/hide-gmail-upgrade-button

यह एक स्वतंत्र एक्सटेंशन है। Google ने इसका समर्थन या प्रायोजन नहीं किया है।

================================================================================

## Thai (th)

ส่วนขยายนี้ซ่อนปุ่มที่คุณเลือกในบริการของ Google ให้ไอคอนข้างเคียงขยับเข้ามาเติมพื้นที่ว่าง เปลี่ยนการตั้งค่าได้ในป๊อปอัปของส่วนขยาย โดยมีผลกับแท็บที่เปิดอยู่โดยไม่ต้องโหลดหน้าใหม่

#### คุณสมบัติหลัก

- ซ่อนปุ่ม Upgrade และ Ask Gemini ใน Gmail, Google ไดรฟ์ และ Google เอกสาร
- ซ่อนคำแนะนำ Ask Gemini และ Suggest file moves บนแถบเครื่องมือในไดรฟ์ของฉันและโฟลเดอร์ นอกจากนี้ ทั้งในตำแหน่งเหล่านี้และในหน้าแรกของไดรฟ์ ส่วนขยายยังซ่อนปุ่มคำสั่ง AI สำหรับไฟล์ที่เลือกและ Catch up ในแถวไฟล์ด้วย
- ซ่อนเมนู Gemini ในเอกสารและชีต รวมถึง Analyze with Gemini ในเมนูคลิกขวาของช่วงในชีต
- หากต้องการซ่อนปุ่ม Upgrade ใน Google ปฏิทิน ให้เปิดตัวเลือก «เปิดใช้ใน Google ปฏิทิน» ในป๊อปอัป
- บนเว็บไซต์ YouTube สำหรับคอมพิวเตอร์ ตัวเลือกเดียวซ่อนทั้งปุ่ม Ask YouTube ข้างช่องค้นหาและปุ่ม Ask ใต้วิดีโอ เมื่อเอาเครื่องหมายถูกออก ปุ่มทั้งสองจะกลับมาและสิทธิ์เข้าถึงยังคงอยู่ เพิกถอนสิทธิ์ได้ในการตั้งค่าเบราว์เซอร์
- อินเทอร์เฟซรองรับ 40 ภาษา

#### เมื่อ Google เปลี่ยนอินเทอร์เฟซ

หากปุ่มกลับมาแสดงอีกครั้ง ส่วนขยายอาจจำปุ่มนั้นไม่ได้หลังจากอินเทอร์เฟซเปลี่ยนไป คุณรายงานปัญหาได้จากลิงก์ในป๊อปอัป

#### สิทธิ์ที่ใช้

- พื้นที่จัดเก็บ — เก็บการตั้งค่า เวลาที่แสดงประกาศครั้งแรก และข้อมูลสำหรับลองบันทึกการตั้งค่าอีกครั้งหากบันทึกไม่สำเร็จไว้ในเบราว์เซอร์
- การเรียกใช้สคริปต์ — ใช้การตั้งค่ากับแท็บที่เปิดอยู่แล้วขณะให้สิทธิ์เข้าถึง
- การเข้าถึง mail.google.com, drive.google.com และ docs.google.com — เพื่อซ่อนปุ่มบนเว็บไซต์เหล่านี้
- การเข้าถึง calendar.google.com (ไม่บังคับ) — ระบบขอสิทธิ์เมื่อเปิดตัวเลือก «เปิดใช้ใน Google ปฏิทิน» และเพิกถอนสิทธิ์เมื่อปิดตัวเลือก
- การเข้าถึง www.youtube.com (ไม่บังคับ) — ระบบขอสิทธิ์เมื่อคุณเปิดการซ่อนปุ่มบน YouTube ครั้งแรก

#### ความเป็นส่วนตัว

ไม่ต้องใช้บัญชี ส่วนขยายไม่เก็บรวบรวมข้อมูล ไม่ใช้ระบบวิเคราะห์ และไม่ส่งคำขอผ่านเครือข่าย ข้อมูลที่บันทึกจะอยู่ในเบราว์เซอร์ของคุณ

นโยบายความเป็นส่วนตัว — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

ฟรีและโอเพนซอร์ส — https://github.com/maximtop/hide-gmail-upgrade-button

ส่วนขยายนี้เป็นอิสระและไม่ได้รับการรับรองหรือการสนับสนุนจาก Google

================================================================================

## Indonesian (id)

Ekstensi ini menyembunyikan tombol yang Anda pilih di layanan Google. Ikon di sebelahnya mengisi ruang yang kosong. Ubah pengaturan di jendela ekstensi dan lihat hasilnya di tab yang masih terbuka tanpa memuat ulang halaman.

#### Fitur utama

- Menyembunyikan tombol Upgrade dan Ask Gemini di Gmail, Google Drive, dan Google Docs.
- Menyembunyikan saran Ask Gemini dan Suggest file moves di toolbar Drive Saya dan folder. Di sana dan di halaman beranda Drive, ekstensi juga menyembunyikan tindakan AI untuk file yang dipilih dan Catch up di baris file.
- Menyembunyikan menu Gemini di Dokumen dan Spreadsheet, serta Analyze with Gemini di menu klik kanan rentang di Spreadsheet.
- Untuk menyembunyikan tombol Upgrade di Google Kalender, nyalakan opsi «Aktifkan di Google Kalender» di jendela ekstensi.
- Di situs desktop YouTube, satu opsi menyembunyikan tombol Ask YouTube di samping kolom pencarian dan tombol Ask di bawah video. Hapus centang untuk menampilkan kembali kedua tombol. Izin akses tetap berlaku dan dapat dicabut lewat setelan browser.
- Antarmuka tersedia dalam 40 bahasa.

#### Saat Google mengubah tampilan

Jika sebuah tombol muncul kembali, ekstensi mungkin sudah tidak mengenalinya setelah perubahan tampilan. Anda bisa melaporkan masalah melalui tautan di jendela ekstensi.

#### Izin yang digunakan

- Penyimpanan — menyimpan pengaturan, waktu pertama kali pengumuman ditampilkan, dan informasi untuk mencoba kembali jika pengaturan gagal disimpan. Data ini disimpan di browser.
- Skrip — menerapkan pengaturan juga pada tab yang sudah terbuka saat izin diberikan.
- Akses ke mail.google.com, drive.google.com, dan docs.google.com — untuk menyembunyikan tombol di situs-situs tersebut.
- Akses ke calendar.google.com (opsional) — diminta saat Anda menyalakan opsi «Aktifkan di Google Kalender» dan dicabut saat Anda mematikannya.
- Akses ke www.youtube.com (opsional) — diminta saat pertama kali Anda mengaktifkan penyembunyian tombol di YouTube.

#### Privasi

Anda tidak perlu membuat akun. Ekstensi ini tidak mengumpulkan data, menggunakan analitik, atau mengirim permintaan jaringan. Informasi yang disimpan tetap berada di browser Anda.

Kebijakan privasi — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Gratis dan bersumber terbuka — https://github.com/maximtop/hide-gmail-upgrade-button

Ekstensi ini independen. Google tidak mendukung atau mensponsorinya.

================================================================================

## Filipino (fil)

Itinatago ng extension ang mga button na pinili mo sa mga serbisyo ng Google. Pinupunan ng mga katabing icon ang puwang na naiwan. Baguhin ang mga setting sa popup ng extension. Agad na makikita ang pagbabago sa mga bukas na tab nang hindi kailangang i-reload ang mga ito.

#### Mga pangunahing tampok

- Itinatago ang Upgrade at Ask Gemini sa Gmail, Google Drive, at Google Docs.
- Itinatago ang mga mungkahing Ask Gemini at Suggest file moves sa toolbar ng Aking Drive at ng mga folder. Doon at sa home page ng Drive, itinatago rin ang mga pagkilos ng AI para sa mga napiling file at ang Catch up sa mga hilera ng file.
- Itinatago ang menu na Gemini sa Docs at Sheets, pati ang Analyze with Gemini sa menu ng right-click sa range sa Sheets.
- Para itago ang Upgrade sa Google Calendar, i-on ang «I-enable sa Google Calendar» sa popup.
- Sa desktop site ng YouTube, isang opsyon ang nagtatago sa Ask YouTube sa tabi ng search box at Ask sa ilalim ng mga video. Kapag inalis mo ang check, babalik ang dalawang button. Mananatili ang pahintulot at puwede mo itong bawiin sa settings ng browser.
- Available ang interface sa 40 wika.

#### Kapag binago ng Google ang interface

Kung muling lumitaw ang isang button, maaaring hindi na ito makilala ng extension matapos ang pagbabago. Puwede mong iulat ang problema gamit ang link sa popup.

#### Mga pahintulot

- Storage — iniimbak sa browser ang mga setting, oras ng unang paglabas ng anunsyo, at impormasyong kailangan para subukang i-save muli ang setting kung nabigo ang unang pagtatangka.
- Scripting — inilalapat din ang mga setting sa mga tab na bukas na noong nagbigay ka ng access.
- Access sa mail.google.com, drive.google.com, at docs.google.com — para maitago ang mga button sa mga site na ito.
- Access sa calendar.google.com (opsyonal) — hinihingi kapag in-on mo ang «I-enable sa Google Calendar» at inaalis kapag in-off mo ito.
- Access sa www.youtube.com (opsyonal) — hinihingi kapag pinagana mo sa unang pagkakataon ang pagtatago ng mga button sa YouTube.

#### Privacy

Hindi kailangan ng account. Walang kinokolektang data ang extension, wala itong analytics, at hindi ito nagpapadala ng mga network request. Nananatili sa browser mo ang naka-save na impormasyon.

Patakaran sa privacy — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Libre at open source — https://github.com/maximtop/hide-gmail-upgrade-button

Independent ang extension na ito at hindi ito ineendorso o isini-sponsor ng Google.

================================================================================

## Vietnamese (vi)

Tiện ích ẩn các nút bạn chọn trong dịch vụ của Google. Các biểu tượng lân cận tự dồn lại để lấp chỗ trống. Bạn có thể đổi thiết lập trong cửa sổ bật lên của tiện ích. Thay đổi có hiệu lực ngay trên các thẻ đang mở mà không cần tải lại trang.

#### Tính năng chính

- Ẩn các nút Upgrade và Ask Gemini trong Gmail, Google Drive và Google Tài liệu.
- Ẩn các đề xuất Ask Gemini và Suggest file moves trên thanh công cụ của Drive của tôi và thư mục. Tại đó và trên trang chủ Drive, tiện ích cũng ẩn các thao tác AI cho tệp đã chọn và Catch up trong hàng tệp.
- Ẩn trình đơn Gemini trong Tài liệu và Trang tính, cùng với Analyze with Gemini trong trình đơn chuột phải của dải ô trong Trang tính.
- Để ẩn nút Upgrade trong Lịch Google, hãy bật tùy chọn «Bật trong Lịch Google» trong cửa sổ bật lên.
- Trên trang YouTube dành cho máy tính, một tùy chọn ẩn cả nút Ask YouTube cạnh ô tìm kiếm và nút Ask bên dưới video. Khi bỏ chọn, cả hai nút hiện lại và quyền truy cập vẫn còn hiệu lực. Bạn có thể thu hồi quyền trong phần cài đặt trình duyệt.
- Giao diện hỗ trợ 40 ngôn ngữ.

#### Khi Google thay đổi giao diện

Nếu một nút hiện lại, có thể tiện ích không còn nhận diện được nút đó sau khi giao diện thay đổi. Bạn có thể báo cáo sự cố qua đường liên kết trong cửa sổ bật lên.

#### Quyền truy cập

- Lưu trữ — lưu trong trình duyệt các tùy chọn, thời điểm thông báo xuất hiện lần đầu và thông tin cần thiết để thử lưu lại nếu lần lưu trước thất bại.
- Chạy tập lệnh — áp dụng thiết lập cho cả các thẻ đã mở tại thời điểm cấp quyền truy cập.
- Truy cập mail.google.com, drive.google.com và docs.google.com — để ẩn các nút trên những trang này.
- Truy cập calendar.google.com (không bắt buộc) — tiện ích yêu cầu quyền khi bạn bật «Bật trong Lịch Google». Quyền bị thu hồi khi bạn tắt tùy chọn này.
- Truy cập www.youtube.com (không bắt buộc) — tiện ích yêu cầu quyền khi bạn bật tính năng ẩn nút trên YouTube lần đầu.

#### Quyền riêng tư

Không cần tài khoản. Tiện ích không thu thập dữ liệu, không dùng công cụ phân tích và không gửi yêu cầu qua mạng. Thông tin đã lưu chỉ nằm trong trình duyệt của bạn.

Chính sách quyền riêng tư — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Miễn phí và có mã nguồn mở — https://github.com/maximtop/hide-gmail-upgrade-button

Đây là tiện ích độc lập, không được Google bảo chứng hay tài trợ.

================================================================================

## Japanese (ja)

Google のサービスで、選択したボタンを非表示にする拡張機能です。隣のアイコンが空いたスペースを埋めます。設定は拡張機能のポップアップから変更でき、開いているタブにも再読み込みなしで反映されます。

#### 主な機能

- Gmail、Google ドライブ、Google ドキュメントの Upgrade ボタンと Ask Gemini ボタンを非表示にします。
- マイドライブとフォルダのツールバーに表示される Ask Gemini と Suggest file moves の提案を非表示にします。これらの画面とドライブのホーム画面では、選択したファイルに対する AI のアクションと、ファイルの行の Catch up も非表示にします。
- ドキュメントとスプレッドシートの Gemini メニューと、スプレッドシートのセル範囲の右クリックメニューにある Analyze with Gemini を非表示にします。
- Google カレンダーの Upgrade ボタンを非表示にするには、ポップアップで「Google カレンダーで有効にする」をオンにします。
- パソコン版の YouTube では、1 つの設定で検索欄の横の Ask YouTube ボタンと動画の下の Ask ボタンを非表示にします。チェックを外すと両方のボタンが再表示され、アクセス許可は保持されます。許可はブラウザーの設定で取り消せます。
- インターフェースは 40 言語に対応しています。

#### Google の画面表示が変わった場合

画面の変更後にボタンが再表示される場合、拡張機能がそのボタンを認識できなくなった可能性があります。ポップアップのリンクから問題を報告できます。

#### 権限について

- ストレージ — 設定、お知らせを最初に表示した時刻、設定の保存に失敗したときに再試行するための情報をブラウザーに保存します。
- スクリプトの実行 — アクセスを許可した時点ですでに開いているタブにも設定を適用します。
- mail.google.com、drive.google.com、docs.google.com へのアクセス — これらのサイトでボタンを非表示にするために必要です。
- calendar.google.com へのアクセス（任意） — 「Google カレンダーで有効にする」をオンにすると許可が求められ、オフにすると許可が取り消されます。
- www.youtube.com へのアクセス（任意） — YouTube のボタンを初めて非表示にするときに許可が求められます。

#### プライバシー

アカウントは不要です。この拡張機能はデータを収集せず、アクセス解析を行わず、ネットワークリクエストも送信しません。保存した情報はお使いのブラウザー内に留まります。

プライバシーポリシー — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

無料のオープンソース拡張機能 — https://github.com/maximtop/hide-gmail-upgrade-button

この拡張機能は独立したプロジェクトであり、Google の承認や支援は受けていません。

================================================================================

## Korean (ko)

이 확장 프로그램은 Google 서비스에서 선택한 버튼을 숨깁니다. 버튼이 있던 자리에는 옆에 있는 아이콘이 들어옵니다. 팝업에서 설정을 바꾸면 이미 열려 있는 탭에도 새로고침 없이 적용됩니다.

#### 주요 기능

- Gmail, Google Drive, Google Docs에서 Upgrade 버튼과 Ask Gemini 버튼을 숨깁니다.
- 내 드라이브와 폴더 도구 모음의 Ask Gemini와 Suggest file moves 제안을 숨깁니다. 이 두 곳과 Drive 홈 화면에서는 선택한 파일의 AI 작업과 파일 행의 Catch up도 숨깁니다.
- Docs와 Sheets의 Gemini 메뉴를 숨기고, Sheets에서 셀 범위를 마우스 오른쪽 버튼으로 클릭하면 나오는 메뉴의 Analyze with Gemini도 숨깁니다.
- Google Calendar의 Upgrade 버튼을 숨기려면 팝업에서 “Google Calendar에서 사용 설정하기”를 켜세요.
- 컴퓨터용 YouTube 사이트에서 하나의 설정으로 검색창 옆 Ask YouTube 버튼과 동영상 아래 Ask 버튼을 숨깁니다. 체크를 해제하면 두 버튼이 다시 표시되고 액세스 권한은 유지됩니다. 권한은 브라우저 설정에서 취소할 수 있습니다.
- 인터페이스는 40개 언어로 제공됩니다.

#### Google 인터페이스가 바뀌면

버튼이 다시 나타났다면 화면 변경 후 확장 프로그램이 버튼을 인식하지 못하는 것일 수 있습니다. 팝업의 링크를 통해 문제를 신고할 수 있습니다.

#### 권한 안내

- 저장소 — 설정, 알림을 처음 표시한 시각, 저장에 실패했을 때 다시 시도하는 데 필요한 정보를 브라우저에 저장합니다.
- 스크립트 실행 — 액세스를 허용할 때 이미 열려 있던 탭에도 설정을 적용합니다.
- mail.google.com, drive.google.com, docs.google.com 액세스 — 해당 사이트에서 버튼을 숨기는 데 필요합니다.
- calendar.google.com 액세스(선택 사항) — “Google Calendar에서 사용 설정하기”를 켜면 권한을 요청하며 이 옵션을 끄면 권한이 해제됩니다.
- www.youtube.com 액세스(선택 사항) — YouTube 버튼 숨기기를 처음 켤 때 권한을 요청합니다.

#### 개인정보 보호

계정이 필요하지 않습니다. 확장 프로그램은 데이터를 수집하거나 분석 도구를 사용하거나 네트워크 요청을 보내지 않습니다. 저장된 정보는 브라우저에만 남습니다.

개인정보처리방침 — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

무료 오픈 소스 — https://github.com/maximtop/hide-gmail-upgrade-button

이 확장 프로그램은 독립적으로 개발되었으며 Google의 승인이나 후원을 받지 않습니다.

================================================================================

## Chinese, Simplified (zh_CN)

这款扩展可以隐藏你在 Google 服务中选定的按钮，相邻图标会填补空位。在扩展的弹窗中更改设置后，无需刷新，已打开的标签页也会应用新设置。

#### 主要功能

- 隐藏 Gmail、Google 云端硬盘和 Google 文档中的 Upgrade 和 Ask Gemini 按钮。
- 隐藏“我的云端硬盘”和文件夹工具栏中的 Ask Gemini 和 Suggest file moves 建议。在这些位置和云端硬盘首页，还会隐藏针对所选文件的 AI 操作以及文件行中的 Catch up。
- 隐藏 Google 文档和 Google 表格中的 Gemini 菜单，以及 Google 表格选区右键菜单中的 Analyze with Gemini。
- 要隐藏 Google 日历中的 Upgrade 按钮，请在弹窗中开启“在 Google 日历中启用”。
- 在桌面版 YouTube 网页上，一个选项即可隐藏搜索框旁的 Ask YouTube 按钮和视频下方的 Ask 按钮。取消勾选后，两个按钮会重新显示，访问权限会保留。你可以在浏览器设置中撤销权限。
- 界面支持 40 种语言。

#### Google 更改界面时

如果按钮重新出现，扩展可能无法识别改版后的按钮。你可以通过弹窗中的链接报告问题。

#### 权限说明

- 存储 — 在浏览器中保存设置、公告首次显示的时间，以及设置保存失败时重试所需的信息。
- 运行脚本 — 向扩展授予访问权限时，将设置应用到已打开的相关标签页。
- 访问 mail.google.com、drive.google.com 和 docs.google.com — 用于在这些网站上隐藏按钮。
- 访问 calendar.google.com（可选） — 开启“在 Google 日历中启用”时请求权限，关闭该选项时撤销权限。
- 访问 www.youtube.com（可选） — 首次开启 YouTube 按钮隐藏功能时请求权限。

#### 隐私

无需账号。扩展不收集数据，不使用分析工具，也不会发送网络请求。保存的信息只留在你的浏览器中。

隐私政策 — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

免费开源 — https://github.com/maximtop/hide-gmail-upgrade-button

本扩展为独立项目，未获 Google 认可或赞助。

================================================================================

## Chinese, Traditional (zh_TW)

這款擴充功能可隱藏你在 Google 服務中選取的按鈕，旁邊的圖示會補上空位。在擴充功能的彈出視窗中變更設定後，已開啟的分頁不必重新整理就會套用。

#### 主要功能

- 隱藏 Gmail、Google 雲端硬碟和 Google 文件中的 Upgrade 和 Ask Gemini 按鈕。
- 隱藏「我的雲端硬碟」和資料夾工具列上的 Ask Gemini 和 Suggest file moves 建議。在這些位置和雲端硬碟首頁，也會隱藏針對所選檔案的 AI 動作，以及檔案列中的 Catch up。
- 隱藏文件和試算表中的 Gemini 選單，以及試算表選取範圍右鍵選單中的 Analyze with Gemini。
- 若要隱藏 Google 日曆中的 Upgrade 按鈕，請在彈出視窗中開啟「在 Google 日曆中啟用」。
- 在電腦版 YouTube 網站上，一個選項就能隱藏搜尋欄旁的 Ask YouTube 按鈕和影片下方的 Ask 按鈕。取消勾選後，兩個按鈕都會恢復顯示，存取權限會保留。你可以在瀏覽器設定中撤銷權限。
- 介面支援 40 種語言。

#### Google 變更介面時

若按鈕再次出現，擴充功能可能已無法辨識改版後的按鈕。你可以用彈出視窗中的連結回報問題。

#### 權限說明

- 儲存空間 — 將設定、公告首次顯示的時間，以及設定儲存失敗時重試所需的資訊保存在瀏覽器中。
- 執行指令碼 — 授予存取權限時，將設定套用到已經開啟的相關分頁。
- 存取 mail.google.com、drive.google.com 和 docs.google.com — 用於隱藏這些網站上的按鈕。
- 存取 calendar.google.com（選用） — 開啟「在 Google 日曆中啟用」時要求權限，關閉該選項時撤銷權限。
- 存取 www.youtube.com（選用） — 第一次開啟 YouTube 按鈕隱藏功能時要求權限。

#### 隱私權

不需要帳戶。擴充功能不會收集資料、使用分析工具或發送網路要求。儲存的資訊只會留在你的瀏覽器裡。

隱私權政策 — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

免費且開放原始碼 — https://github.com/maximtop/hide-gmail-upgrade-button

這是獨立專案，未獲 Google 認可或贊助。

================================================================================

## Catalan (ca)

Aquesta extensió amaga els botons que trieu als serveis de Google. Les icones veïnes ocupen l’espai lliure. Podeu canviar la configuració a la finestra emergent. Els canvis s’apliquen a les pestanyes obertes sense haver de recarregar-les.

#### Funcions principals

- Amaga els botons Upgrade i Ask Gemini a Gmail, Google Drive i Google Docs.
- Amaga els suggeriments Ask Gemini i Suggest file moves de la barra d’eines de «La meva unitat» i de les carpetes. Allà i a la pàgina d’inici de Drive també amaga les accions d’IA per als fitxers seleccionats i Catch up a les files de fitxers.
- Amaga el menú Gemini a Documents i a Fulls de càlcul, i Analyze with Gemini al menú contextual d’un interval a Fulls de càlcul.
- Per amagar el botó Upgrade a Google Calendar, marqueu «Activa a Google Calendar» a la finestra emergent.
- Al web de YouTube per a ordinadors, una sola opció amaga el botó Ask YouTube al costat del cercador i el botó Ask sota els vídeos. Si desmarqueu la casella, tots dos botons tornen a aparèixer i el permís es manté. Podeu revocar-lo des de la configuració del navegador.
- Interfície disponible en 40 idiomes.

#### Quan Google canvia la interfície

Si torna a aparèixer un botó, pot ser que l’extensió ja no el reconegui després del canvi. Podeu comunicar el problema amb l’enllaç de la finestra emergent.

#### Permisos

- Emmagatzematge — desa al navegador la configuració, l’hora en què es mostra l’avís per primer cop i la informació necessària per tornar a provar de desar un ajust si hi ha hagut un error.
- Execució de scripts — aplica els ajustos a les pestanyes que ja eren obertes quan heu concedit l’accés.
- Accés a mail.google.com, drive.google.com i docs.google.com — necessari per amagar els botons en aquests llocs.
- Accés a calendar.google.com (opcional) — es demana quan marqueu «Activa a Google Calendar» i es revoca quan desmarqueu l’opció.
- Accés a www.youtube.com (opcional) — es demana la primera vegada que activeu l’opció per amagar els botons de YouTube.

#### Privadesa

No cal cap compte. L’extensió no recopila dades, no utilitza eines d’analítica i no envia peticions de xarxa. La informació desada queda al vostre navegador.

Política de privadesa — https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Gratuïta i de codi obert — https://github.com/maximtop/hide-gmail-upgrade-button

És una extensió independent que no compta amb el suport ni amb el patrocini de Google.
