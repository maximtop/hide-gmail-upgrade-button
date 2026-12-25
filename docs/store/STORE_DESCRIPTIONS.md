# Store descriptions

Shared full descriptions for Chrome Web Store, Edge Add-ons and Firefox AMO.
See [store overrides](STORE_LISTING.md#generate-store-descriptions) and the
[Chrome checklist](STORE_LISTING.md#chrome-web-store-checklist) before editing.
When a phrase with a full-width colon follows a site name, leave a space right
after the name (`www.youtube.com 网站：`), or Firefox AMO can fail on the text.
Keep the independence statement short. Repeating the brand list in the
footer triggered a keyword spam rejection.

Run `pnpm store:descriptions` and use `build/store-descriptions/<store>/<locale>.txt`.
Titles and summaries come from `name` and `description` in
`src/_locales/<locale>/messages.json`.

---

## English (en)

Hides the Upgrade and Ask Gemini buttons in Gmail, Google Drive, Docs, Sheets and Slides. Every button has its own switch, so you can keep the ones you use.

#### What it hides

- Upgrade: the button itself and the subscription banner in Docs.
- Ask Gemini: the button itself, AI actions for files in Drive, the Gemini menu in Docs and Sheets, and Analyze with Gemini in Sheets.
- Suggest file moves: the suggestion above your files in My Drive and in folders.
- Ask YouTube: the button next to search and the Ask button below videos, on the desktop site.

#### How it works

- It works right after installation, even in tabs that are already open.
- The arrow next to a switch shows what gets hidden, and where.
- Turn off “Hide buttons” at the top of the popup to bring every button back. Turn it on again to hide the same ones.
- Two sites are optional. Check “Calendar” or turn on “Ask YouTube”, and your browser will ask for access.
- The interface is available in 40 languages.

#### Permissions

- Storage keeps your choices and the extension’s own state on your device.
- Scripting applies the extension to tabs that are already open.
- Access to mail.google.com, drive.google.com and docs.google.com is needed to find the buttons.
- Access to calendar.google.com and www.youtube.com is requested only when you turn on hiding there. Turning Calendar off also removes access to it. YouTube access stays until you remove it in your browser’s extension settings.

#### Privacy

No account, no analytics, no data collection, no network requests. The extension looks for the buttons right on your device. Privacy policy: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Free and open source: https://github.com/maximtop/hide-gmail-upgrade-button

This extension is not affiliated with, endorsed by, or sponsored by Google.

================================================================================

## Russian (ru)

Скрывает кнопки Upgrade и Ask Gemini в Gmail, Google Диске, Документах, Таблицах и Презентациях. У каждой кнопки свой переключатель, так что нужные можно оставить.

#### Что скрывает расширение

- Upgrade: сама кнопка, а в Документах ещё и баннер с предложением подписки.
- Ask Gemini: сама кнопка, ИИ-действия с файлами на Диске, меню Gemini в Документах и Таблицах, а также команда Analyze with Gemini в Таблицах.
- Suggest file moves: подсказка над списком файлов в «Моём диске» и в папках.
- Ask YouTube: кнопка рядом со строкой поиска и кнопка Ask под видео в версии сайта для ПК.

#### Как это работает

- Работает сразу после установки, даже в уже открытых вкладках.
- Стрелка рядом с переключателем показывает, что и где скрывается.
- Чтобы вернуть все кнопки, выключите «Скрывать кнопки» вверху. Включите снова — и скроются те же самые.
- Ещё два сайта — по желанию. Отметьте «Календарь» или включите «Ask YouTube», и браузер попросит разрешить доступ.
- Интерфейс доступен на 40 языках.

#### Разрешения

- Хранилище — чтобы сохранять на устройстве ваш выбор и служебные данные расширения.
- Запуск скриптов — чтобы расширение заработало в уже открытых вкладках.
- Доступ к mail.google.com, drive.google.com и docs.google.com — чтобы находить кнопки.
- Доступ к calendar.google.com и www.youtube.com запрашивается, только когда вы включаете скрытие кнопок на этих сайтах. Если выключить Календарь, расширение потеряет к нему доступ. Доступ к YouTube остаётся, пока вы не отзовёте его в настройках расширения в браузере.

#### Конфиденциальность

Без аккаунта, без аналитики, без сбора данных, без сетевых запросов. Расширение ищет кнопки прямо на вашем устройстве. Политика конфиденциальности: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Бесплатно, с открытым исходным кодом: https://github.com/maximtop/hide-gmail-upgrade-button

Это расширение не связано с компанией Google, не одобрено и не спонсируется ею.

================================================================================

## German (de)

Blendet die Schaltflächen „Upgrade“ und „Ask Gemini“ in Gmail, Google Drive, Docs, Sheets und Präsentationen aus. Jede Schaltfläche hat einen eigenen Schalter. So behalten Sie, was Sie nutzen.

#### Was ausgeblendet wird

- Upgrade: die Schaltfläche selbst und das Abo-Banner in Docs.
- Ask Gemini: die Schaltfläche selbst, KI-Aktionen für Dateien in Drive, das Gemini-Menü in Docs und Sheets sowie „Analyze with Gemini“ in Sheets.
- Suggest file moves: der Vorschlag über Ihren Dateien in „Meine Ablage“ und in Ordnern.
- Ask YouTube: die Schaltfläche neben der Suche und „Ask“ unter Videos, jeweils in der Desktopversion.

#### So funktioniert es

- Direkt nach der Installation aktiv, auch in bereits geöffneten Tabs.
- Der Pfeil neben einem Schalter zeigt, was wo ausgeblendet wird.
- Schalten Sie oben „Schaltflächen ausblenden“ aus, um alle Schaltflächen wieder einzublenden. Schalten Sie die Option erneut ein, um dieselben Schaltflächen wieder auszublenden.
- Zwei Websites sind optional. Setzen Sie ein Häkchen bei „Kalender“ oder schalten Sie „Ask YouTube“ ein. Ihr Browser fragt Sie dann, ob Sie den Zugriff erlauben.
- Die Oberfläche ist in 40 Sprachen verfügbar.

#### Berechtigungen

- Speicher: damit Ihre Auswahl und der interne Status der Erweiterung auf Ihrem Gerät erhalten bleiben.
- Skriptausführung: damit die Erweiterung auch in bereits geöffneten Tabs funktioniert.
- Zugriff auf mail.google.com, drive.google.com und docs.google.com: damit die Erweiterung die Schaltflächen findet.
- Zugriff auf calendar.google.com und www.youtube.com: wird erst angefragt, wenn Sie auch dort Schaltflächen ausblenden möchten. Wenn Sie „Kalender“ wieder ausschalten, endet auch der Zugriff. Der Zugriff auf YouTube bleibt dagegen bestehen, bis Sie ihn in den Erweiterungseinstellungen Ihres Browsers entfernen.

#### Datenschutz

Kein Konto, keine Analysedienste, keine Datenerhebung, keine Netzwerkanfragen. Die Erweiterung sucht die Schaltflächen direkt auf Ihrem Gerät. Datenschutzerklärung: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Kostenlos und quelloffen: https://github.com/maximtop/hide-gmail-upgrade-button

Diese Erweiterung steht in keiner Verbindung zu Google und wird von Google weder empfohlen noch gesponsert.

================================================================================

## French (fr)

Masque les boutons Upgrade et Ask Gemini dans Gmail, Google Drive, Docs, Sheets et Slides. Chaque bouton a son propre interrupteur : vous pouvez garder ceux que vous utilisez.

#### Ce que l’extension masque

- Upgrade : le bouton lui-même et la bannière d’abonnement dans Docs.
- Ask Gemini : le bouton lui-même, les actions d’IA pour les fichiers dans Drive, le menu Gemini dans Docs et Sheets, ainsi qu’Analyze with Gemini dans Sheets.
- Suggest file moves : la suggestion affichée au-dessus de vos fichiers dans Mon Drive et dans les dossiers.
- Ask YouTube : le bouton à côté de la barre de recherche et le bouton Ask sous les vidéos, dans la version pour ordinateur.

#### Comment ça marche

- L’extension fonctionne dès l’installation, même dans les onglets déjà ouverts.
- La flèche à côté de chaque interrupteur montre ce qui est masqué, et où.
- Désactivez « Masquer les boutons », en haut, pour faire réapparaître tous les boutons. Réactivez cette option pour masquer à nouveau les mêmes.
- Deux sites sont facultatifs. Cochez « Agenda » ou activez « Ask YouTube », et votre navigateur vous demandera d’autoriser l’accès.
- L’interface est disponible en 40 langues.

#### Autorisations

- Le stockage conserve vos choix et l’état de l’extension sur votre appareil.
- L’exécution de scripts permet d’appliquer l’extension aux onglets déjà ouverts.
- L’accès à mail.google.com, drive.google.com et docs.google.com est nécessaire pour repérer les boutons.
- L’accès à calendar.google.com et à www.youtube.com n’est demandé que si vous choisissez d’y masquer des boutons. Si vous décochez Agenda, l’extension n’y a plus accès. Pour YouTube, l’accès reste accordé tant que vous ne le retirez pas dans les paramètres des extensions de votre navigateur.

#### Confidentialité

Aucun compte, aucune statistique d’utilisation, aucune collecte de données, aucune requête réseau. L’extension repère les boutons directement sur votre appareil. Politique de confidentialité : https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Gratuite et open source : https://github.com/maximtop/hide-gmail-upgrade-button

Cette extension n’est pas affiliée à Google, qui ne l’a ni approuvée ni sponsorisée.

================================================================================

## Spanish (es)

Oculta los botones Upgrade y Ask Gemini en Gmail, Google Drive, Documentos, Hojas de cálculo y Presentaciones. Cada botón tiene su propio interruptor, así que puedes quedarte con los que usas.

#### Qué oculta

- Upgrade: el propio botón y el banner de suscripción de Documentos.
- Ask Gemini: el propio botón, las acciones de IA para los archivos de Drive, el menú Gemini de Documentos y Hojas de cálculo, y Analyze with Gemini en Hojas de cálculo.
- Suggest file moves: la sugerencia que aparece encima de tus archivos en Mi unidad y en las carpetas.
- Ask YouTube: el botón junto al buscador y el botón Ask que aparece debajo de los vídeos, en la versión para ordenadores.

#### Cómo funciona

- La extensión funciona nada más instalarla, incluso en las pestañas que ya tengas abiertas.
- La flecha junto a cada interruptor muestra qué se oculta y dónde.
- Desactiva «Ocultar botones», en la parte superior, para recuperar todos los botones. Vuelve a activarlo para ocultar los mismos que antes.
- Hay dos sitios opcionales. Marca «Calendar» o activa «Ask YouTube» y el navegador te pedirá que permitas el acceso.
- La interfaz está disponible en 40 idiomas.

#### Permisos

- El almacenamiento guarda en tu dispositivo tus preferencias y el estado de la propia extensión.
- El permiso de scripts sirve para aplicar la extensión a las pestañas que ya están abiertas.
- El acceso a mail.google.com, drive.google.com y docs.google.com es necesario para encontrar los botones.
- El acceso a calendar.google.com y www.youtube.com solo se pide si decides ocultar botones también ahí. Si desmarcas Calendar, el acceso se retira. El de YouTube se mantiene hasta que lo quites en los ajustes de extensiones del navegador.

#### Privacidad

Sin cuenta, sin estadísticas de uso, sin recogida de datos y sin solicitudes de red. La extensión busca los botones directamente en tu dispositivo. Política de privacidad: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Gratuita y de código abierto: https://github.com/maximtop/hide-gmail-upgrade-button

Esta extensión no está afiliada a Google ni cuenta con su respaldo o patrocinio.

================================================================================

## Spanish, Latin America (es_419)

Oculta los botones Upgrade y Ask Gemini en Gmail, Google Drive, Documentos, Hojas de cálculo y Presentaciones. Cada botón tiene su propio interruptor, así que puedes quedarte con los que usas.

#### Qué oculta

- Upgrade: el botón en sí y el banner de suscripción de Documentos.
- Ask Gemini: el botón en sí, las acciones de IA para los archivos de Drive, el menú Gemini de Documentos y Hojas de cálculo, y Analyze with Gemini en Hojas de cálculo.
- Suggest file moves: la sugerencia que aparece encima de tus archivos en Mi unidad y en las carpetas.
- Ask YouTube: el botón junto al buscador y el botón Ask que aparece debajo de los videos, en la versión para computadoras.

#### Cómo funciona

- La extensión funciona en cuanto la instalas, incluso en las pestañas que ya tengas abiertas.
- La flecha junto a cada interruptor muestra qué se oculta y dónde.
- Desactiva «Ocultar botones», en la parte superior, para recuperar todos los botones. Vuelve a activarlo para ocultar los mismos que antes.
- Hay dos sitios opcionales. Marca «Calendario» o activa «Ask YouTube» y el navegador te pedirá que permitas el acceso.
- La interfaz está disponible en 40 idiomas.

#### Permisos

- El almacenamiento guarda en tu dispositivo tus preferencias y el estado de la propia extensión.
- El permiso de scripts sirve para aplicar la extensión a las pestañas que ya están abiertas.
- El acceso a mail.google.com, drive.google.com y docs.google.com es necesario para encontrar los botones.
- El acceso a calendar.google.com y www.youtube.com solo se solicita si decides ocultar botones también ahí. Si desmarcas Calendario, el acceso se retira. El de YouTube se mantiene hasta que lo quites en la configuración de extensiones del navegador.

#### Privacidad

Sin cuenta, sin análisis de uso, sin recopilación de datos y sin solicitudes de red. La extensión busca los botones directamente en tu dispositivo. Política de privacidad: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Gratuita y de código abierto: https://github.com/maximtop/hide-gmail-upgrade-button

Esta extensión no está afiliada a Google ni cuenta con su respaldo o patrocinio.

================================================================================

## Italian (it)

Nasconde i pulsanti Upgrade e Ask Gemini in Gmail, Google Drive, Documenti, Fogli e Presentazioni. Ogni pulsante ha il suo interruttore, così puoi tenere quelli che usi.

#### Cosa nasconde

- Upgrade: il pulsante stesso e il banner dell’abbonamento in Documenti.
- Ask Gemini: il pulsante stesso, le azioni AI per i file di Drive, il menu Gemini in Documenti e Fogli, e Analyze with Gemini in Fogli.
- Suggest file moves: il suggerimento che appare sopra i tuoi file in Il mio Drive e nelle cartelle.
- Ask YouTube: il pulsante accanto alla barra di ricerca e il pulsante Ask sotto i video, nella versione desktop del sito.

#### Come funziona

- L’estensione funziona appena installata, anche nelle schede già aperte.
- La freccia accanto a ogni interruttore mostra cosa viene nascosto e dove.
- Disattiva «Nascondi i pulsanti» in alto per far riapparire tutti i pulsanti. Riattivalo per nascondere di nuovo gli stessi.
- Due siti sono facoltativi. Seleziona «Calendar» o attiva «Ask YouTube» e il browser ti chiederà di consentire l’accesso.
- L’interfaccia è disponibile in 40 lingue.

#### Autorizzazioni

- L’archiviazione conserva sul tuo dispositivo le tue scelte e lo stato dell’estensione.
- L’esecuzione di script serve ad applicare l’estensione alle schede già aperte.
- L’accesso a mail.google.com, drive.google.com e docs.google.com è necessario per trovare i pulsanti.
- L’accesso a calendar.google.com e www.youtube.com viene richiesto solo se scegli di nascondere i pulsanti anche lì. Se deselezioni Calendar, l’accesso viene revocato. Quello a YouTube resta finché non lo rimuovi nelle impostazioni delle estensioni del browser.

#### Privacy

Nessun account, nessuna analisi dei dati, nessuna raccolta dati, nessuna richiesta di rete. L’estensione cerca i pulsanti direttamente sul tuo dispositivo. Informativa sulla privacy: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Gratuita e open source: https://github.com/maximtop/hide-gmail-upgrade-button

Questa estensione non è affiliata a Google, che non l’ha né approvata né sponsorizzata.

================================================================================

## Portuguese, Brazil (pt_BR)

Oculta os botões Upgrade e Ask Gemini no Gmail, Google Drive, Docs, Planilhas e Slides. Cada botão tem seu próprio interruptor, então você pode manter os que usa.

#### O que a extensão oculta

- Upgrade: o próprio botão e o banner de planos de assinatura no Docs.
- Ask Gemini: o próprio botão, as ações de IA para arquivos no Drive, o menu Gemini no Docs e no Planilhas, além da opção Analyze with Gemini no Planilhas.
- Suggest file moves: a sugestão acima dos seus arquivos no Meu Drive e nas pastas.
- Ask YouTube: o botão ao lado da barra de pesquisa e o botão Ask abaixo dos vídeos, no site para computador.

#### Como funciona

- Funciona logo após a instalação, até nas abas que já estavam abertas.
- A seta ao lado do interruptor mostra o que fica oculto e onde.
- Desative “Ocultar botões”, no topo, e todos os botões voltam a aparecer. Ative de novo para ocultar os mesmos.
- Dois sites são opcionais. Marque “Agenda” ou ative “Ask YouTube”, e o navegador vai pedir permissão de acesso.
- A interface está disponível em 40 idiomas.

#### Permissões

- O armazenamento guarda no dispositivo as suas escolhas e o estado da própria extensão.
- A execução de scripts aplica a extensão às abas que já estão abertas.
- O acesso a mail.google.com, drive.google.com e docs.google.com é necessário para encontrar os botões.
- O acesso a calendar.google.com e www.youtube.com só é solicitado quando você escolhe ocultar botões nesses sites. Se você desmarcar a Agenda, o acesso a ela é removido. O acesso ao YouTube permanece até que você o remova nas configurações da extensão no navegador.

#### Privacidade

Sem cadastro, sem ferramentas de análise, sem coleta de dados, sem solicitações de rede. A extensão procura os botões diretamente no seu dispositivo. Política de privacidade: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Gratuita e de código aberto: https://github.com/maximtop/hide-gmail-upgrade-button

Esta extensão não é afiliada ao Google, nem endossada ou patrocinada por ele.

================================================================================

## Portuguese, Portugal (pt_PT)

Oculta os botões Upgrade e Ask Gemini no Gmail, Google Drive, Docs, Sheets e Slides. Cada botão tem o seu próprio interruptor, por isso pode manter os que usa.

#### O que a extensão oculta

- Upgrade: o próprio botão e a faixa promocional de subscrição no Docs.
- Ask Gemini: o próprio botão, as ações de IA para ficheiros no Drive, o menu Gemini no Docs e no Sheets, bem como a opção Analyze with Gemini no Sheets.
- Suggest file moves: a sugestão acima dos seus ficheiros em «O meu disco» e nas pastas.
- Ask YouTube: o botão junto à pesquisa e o botão Ask por baixo dos vídeos, no site para computador.

#### Como funciona

- Funciona logo após a instalação, mesmo nos separadores que já estavam abertos.
- A seta ao lado do interruptor mostra o que fica oculto e onde.
- Desative «Ocultar botões», no topo, e todos os botões voltam a aparecer. Ative novamente para ocultar os mesmos.
- Dois sites são opcionais. Selecione «Calendário» ou ative «Ask YouTube» e o navegador vai pedir-lhe que autorize o acesso.
- A interface está disponível em 40 idiomas.

#### Permissões

- O armazenamento guarda no dispositivo as suas escolhas e o estado da própria extensão.
- A execução de scripts aplica a extensão aos separadores que já estão abertos.
- O acesso a mail.google.com, drive.google.com e docs.google.com é necessário para encontrar os botões.
- O acesso a calendar.google.com e www.youtube.com só é pedido quando escolhe ocultar botões nesses sites. Se desmarcar o Calendário, o respetivo acesso é retirado. O acesso ao YouTube mantém-se até que o retire nas definições da extensão no navegador.

#### Privacidade

Sem conta, sem ferramentas de análise, sem recolha de dados, sem pedidos de rede. A extensão procura os botões diretamente no seu dispositivo. Política de privacidade: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Gratuita e de código aberto: https://github.com/maximtop/hide-gmail-upgrade-button

Esta extensão não está associada à Google, nem é aprovada ou patrocinada por esta.

================================================================================

## Dutch (nl)

Verbergt de knoppen Upgrade en Ask Gemini in Gmail, Google Drive, Documenten, Spreadsheets en Presentaties. Elke knop heeft een eigen schakelaar, dus de knoppen die je gebruikt, laat je gewoon staan.

#### Wat de extensie verbergt

- Upgrade: de knop zelf en de abonnementsbanner in Documenten.
- Ask Gemini: de knop zelf, AI-acties voor bestanden in Drive, het Gemini-menu in Documenten en Spreadsheets, en Analyze with Gemini in Spreadsheets.
- Suggest file moves: de suggestie boven de bestanden in Mijn Drive en in mappen.
- Ask YouTube: de knop naast het zoekveld en Ask onder video’s op de desktopsite.

#### Hoe het werkt

- De extensie werkt meteen na de installatie, ook in tabbladen die al openstaan.
- Het pijltje naast een schakelaar laat zien wat er wordt verborgen, en waar.
- Zet bovenaan ‘Knoppen verbergen’ uit om alle knoppen terug te halen. Zet het weer aan om dezelfde knoppen te verbergen.
- Twee sites zijn optioneel. Vink ‘Agenda’ aan of zet ‘Ask YouTube’ aan, dan vraagt de browser om toegang.
- De interface is beschikbaar in 40 talen.

#### Machtigingen

- Opslag: bewaart je keuzes en de status van de extensie zelf op je apparaat.
- Scripts: zorgen dat de extensie ook werkt in tabbladen die al openstaan.
- Toegang tot mail.google.com, drive.google.com en docs.google.com is nodig om de knoppen te vinden.
- De extensie vraagt pas om toegang tot calendar.google.com en www.youtube.com als je daar knoppen wilt verbergen. Als je Agenda uitzet, vervalt de toegang daar weer. De toegang tot YouTube blijft bestaan tot je die intrekt in de extensie-instellingen van de browser.

#### Privacy

Geen account, geen analytics, geen gegevensverzameling, geen netwerkverzoeken. De extensie zoekt de knoppen gewoon op je eigen apparaat. Privacybeleid: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Gratis en open source: https://github.com/maximtop/hide-gmail-upgrade-button

Deze extensie is niet gelieerd aan en wordt niet goedgekeurd of gesponsord door Google.

================================================================================

## Danish (da)

Skjuler knapperne Upgrade og Ask Gemini i Gmail, Google Drev, Docs, Sheets og Slides. Hver knap har sin egen kontakt, så du kan beholde dem, du bruger.

#### Hvad udvidelsen skjuler

- Upgrade: selve knappen og abonnementsbanneret i Docs.
- Ask Gemini: selve knappen, AI-handlinger for filer i Drev, Gemini-menuen i Docs og Sheets samt Analyze with Gemini i Sheets.
- Suggest file moves: forslaget over dine filer i Mit drev og i mapper.
- Ask YouTube: knappen ved siden af søgefeltet og Ask under videoer i computerversionen af websitet.

#### Sådan virker det

- Udvidelsen virker straks efter installationen, også i faner, der allerede er åbne.
- Pilen ved siden af en kontakt viser, hvad der skjules, og hvor.
- Øverst kan du slå »Skjul knapper« fra, så alle knapper kommer tilbage. Slå det til igen for at skjule de samme knapper.
- To websites er valgfrie. Sæt flueben ved »Kalender«, eller slå »Ask YouTube« til, så beder browseren om adgang.
- Brugerfladen findes på 40 sprog.

#### Tilladelser

- Lagring: gemmer dine valg og udvidelsens egen status på din enhed.
- Scripts: får udvidelsen til at virke i faner, der allerede er åbne.
- Adgang til mail.google.com, drive.google.com og docs.google.com er nødvendig for at finde knapperne.
- Udvidelsen beder først om adgang til calendar.google.com og www.youtube.com, når du vælger at skjule knapper dér. Slår du Kalender fra, mister udvidelsen den adgang igen. Adgangen til YouTube bevares, indtil du fjerner den i browserens indstillinger for udvidelsen.

#### Privatliv

Ingen konto, ingen analyseværktøjer, ingen dataindsamling og ingen netværksanmodninger. Udvidelsen finder knapperne direkte på din enhed. Privatlivspolitik: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Gratis og med åben kildekode: https://github.com/maximtop/hide-gmail-upgrade-button

Udvidelsen har ingen tilknytning til Google og er hverken godkendt eller sponsoreret af virksomheden.

================================================================================

## Swedish (sv)

Döljer knapparna Upgrade och Ask Gemini i Gmail, Google Drive, Dokument, Kalkylark och Presentationer. Varje knapp har ett eget reglage, så du kan ha kvar de knappar du använder.

#### Det här döljs

- Upgrade: själva knappen och prenumerationsbannern i Dokument.
- Ask Gemini: själva knappen, AI-åtgärder för filer i Drive, Gemini-menyn i Dokument och Kalkylark samt Analyze with Gemini i Kalkylark.
- Suggest file moves: förslaget ovanför dina filer i Min enhet och i mappar.
- Ask YouTube: knappen bredvid sökfältet och Ask under videor i datorversionen av webbplatsen.

#### Så fungerar det

- Tillägget fungerar direkt efter installationen, även i flikar som redan är öppna.
- Pilen bredvid ett reglage visar vad som döljs och var.
- Stäng av ”Dölj knappar” högst upp för att få tillbaka alla knappar. Slå på det igen för att dölja samma knappar.
- Två webbplatser är valfria. Kryssa i ”Kalender” eller slå på ”Ask YouTube”, så ber webbläsaren om åtkomst.
- Gränssnittet finns på 40 språk.

#### Behörigheter

- Lagring: sparar dina val och tilläggets egen status på din enhet.
- Skript: gör att tillägget fungerar i flikar som redan är öppna.
- Åtkomst till mail.google.com, drive.google.com och docs.google.com behövs för att hitta knapparna.
- Tillägget ber om åtkomst till calendar.google.com och www.youtube.com först när du väljer att dölja knappar där. Stänger du av Kalender tas den åtkomsten bort igen. Åtkomsten till YouTube finns kvar tills du tar bort den i webbläsarens inställningar för tillägget.

#### Integritet

Inget konto, inga analysverktyg, ingen datainsamling, inga nätverksanrop. Tillägget letar efter knapparna direkt på din enhet. Integritetspolicy: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Gratis och med öppen källkod: https://github.com/maximtop/hide-gmail-upgrade-button

Tillägget är inte knutet till, godkänt av eller sponsrat av Google.

================================================================================

## Norwegian (nb)

Skjuler knappene Upgrade og Ask Gemini i Gmail, Google Disk, Dokumenter, Regneark og Presentasjoner. Hver knapp har sin egen bryter, så du kan beholde dem du bruker.

#### Dette skjules

- Upgrade: selve knappen og abonnementsbanneret i Dokumenter.
- Ask Gemini: selve knappen, KI-handlinger for filer i Disk, Gemini-menyen i Dokumenter og Regneark samt Analyze with Gemini i Regneark.
- Suggest file moves: forslaget over filene dine i Min disk og i mapper.
- Ask YouTube: knappen ved siden av søkefeltet og Ask under videoer i skrivebordsversjonen av nettstedet.

#### Slik fungerer det

- Utvidelsen virker med en gang den er installert, også i faner som allerede er åpne.
- Pilen ved siden av en bryter viser hva som skjules, og hvor.
- Slå av «Skjul knapper» øverst for å få tilbake alle knappene. Slå det på igjen for å skjule de samme knappene.
- To nettsteder er valgfrie. Kryss av for «Kalender» eller slå på «Ask YouTube», så ber nettleseren om tilgang.
- Grensesnittet finnes på 40 språk.

#### Tillatelser

- Lagring: tar vare på valgene dine og utvidelsens egen status på enheten din.
- Skript: får utvidelsen til å virke i faner som allerede er åpne.
- Tilgang til mail.google.com, drive.google.com og docs.google.com trengs for å finne knappene.
- Utvidelsen ber ikke om tilgang til calendar.google.com og www.youtube.com før du velger å skjule knapper der. Slår du av Kalender, fjernes tilgangen dit igjen. Tilgangen til YouTube beholdes til du fjerner den i nettleserens innstillinger for utvidelsen.

#### Personvern

Ingen konto, ingen analyseverktøy, ingen datainnsamling og ingen nettverksforespørsler. Utvidelsen finner knappene direkte på enheten din. Personvernerklæring: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Gratis og med åpen kildekode: https://github.com/maximtop/hide-gmail-upgrade-button

Utvidelsen har ingen tilknytning til Google og er verken godkjent eller sponset av selskapet.

================================================================================

## Finnish (fi)

Piilottaa Upgrade- ja Ask Gemini -painikkeet Gmailissa, Google Drivessa, Docsissa, Sheetsissä ja Slidesissa. Jokaisella painikkeella on oma kytkin, joten voit jättää näkyviin ne, joita käytät.

#### Mitä laajennus piilottaa

- Upgrade: itse painike ja tilausta mainostava banneri Docsissa.
- Ask Gemini: itse painike, tiedostojen tekoälytoiminnot Drivessa, Gemini-valikko Docsissa ja Sheetsissä sekä Analyze with Gemini Sheetsissä.
- Suggest file moves: ehdotus tiedostojesi yläpuolella Omassa Drivessa ja kansioissa.
- Ask YouTube: painike haun vieressä ja Ask videoiden alla sivuston tietokoneversiossa.

#### Näin se toimii

- Laajennus toimii heti asennuksen jälkeen, myös välilehdillä, jotka ovat jo auki.
- Kytkimen vieressä oleva nuoli näyttää, mitä piilotetaan ja missä.
- Laita ylhäältä ”Piilota painikkeet” pois päältä, niin kaikki painikkeet palaavat. Laita se takaisin päälle, niin samat painikkeet piilotetaan taas.
- Kaksi sivustoa on valinnaisia. Valitse ”Kalenteri” tai laita ”Ask YouTube” päälle, niin selain pyytää käyttöoikeutta.
- Käyttöliittymä on saatavilla 40 kielellä.

#### Käyttöoikeudet

- Tallennus: säilyttää valintasi ja laajennuksen omat tilatiedot laitteellasi.
- Skriptit: ottavat laajennuksen käyttöön välilehdillä, jotka ovat jo auki.
- Pääsy osoitteisiin mail.google.com, drive.google.com ja docs.google.com tarvitaan painikkeiden löytämiseen.
- Laajennus pyytää pääsyä osoitteisiin calendar.google.com ja www.youtube.com vasta, kun otat piilottamisen käyttöön niissä. Kun poistat Kalenterin käytöstä, laajennus luopuu sen käyttöoikeudesta. YouTuben käyttöoikeus säilyy, kunnes poistat sen selaimen laajennusasetuksista.

#### Yksityisyys

Ei tiliä, ei analytiikkaa, ei tietojenkeruuta, ei verkkopyyntöjä. Laajennus etsii painikkeet suoraan laitteellasi. Tietosuojakäytäntö: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Maksuton avoimen lähdekoodin laajennus: https://github.com/maximtop/hide-gmail-upgrade-button

Laajennus on Googlesta riippumaton, eikä yhtiö suosittele tai sponsoroi sitä.

================================================================================

## Polish (pl)

Ukrywa przyciski Upgrade i Ask Gemini w Gmailu, na Dysku Google oraz w Dokumentach, Arkuszach i Prezentacjach. Każdy przycisk ma własny przełącznik, więc możesz zostawić te, z których korzystasz.

#### Co ukrywa

- Upgrade: sam przycisk i baner z ofertą subskrypcji w Dokumentach.
- Ask Gemini: sam przycisk, działania AI dla plików na Dysku, menu Gemini w Dokumentach i Arkuszach oraz polecenie Analyze with Gemini w Arkuszach.
- Suggest file moves: sugestia nad listą plików na Moim dysku i w folderach.
- Ask YouTube: przycisk obok pola wyszukiwania oraz Ask pod filmami w wersji strony na komputery.

#### Jak to działa

- Działa od razu po instalacji, nawet na kartach, które są już otwarte.
- Strzałka obok przełącznika pokazuje, co i gdzie znika.
- Aby przywrócić wszystkie przyciski, wyłącz u góry „Ukrywaj przyciski”. Gdy włączysz tę opcję ponownie, znikną te same co wcześniej.
- Dwie witryny są opcjonalne. Zaznacz „Kalendarz” lub włącz „Ask YouTube”, a przeglądarka poprosi o zezwolenie na dostęp.
- Interfejs jest dostępny w 40 językach.

#### Uprawnienia

- Pamięć przechowuje na urządzeniu Twoje ustawienia i stan samego rozszerzenia.
- Skrypty sprawiają, że rozszerzenie działa także na kartach, które są już otwarte.
- Dostęp do mail.google.com, drive.google.com i docs.google.com jest potrzebny, aby rozszerzenie znalazło przyciski.
- O dostęp do calendar.google.com i www.youtube.com rozszerzenie prosi dopiero wtedy, gdy włączysz tam ukrywanie. Gdy wyłączysz Kalendarz, rozszerzenie traci do niego dostęp. Dostęp do YouTube pozostaje, dopóki nie cofniesz go w ustawieniach rozszerzenia w przeglądarce.

#### Prywatność

Bez konta, bez analityki, bez zbierania danych, bez żądań sieciowych. Rozszerzenie szuka przycisków bezpośrednio na Twoim urządzeniu. Polityka prywatności: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Bezpłatne, z otwartym kodem źródłowym: https://github.com/maximtop/hide-gmail-upgrade-button

To rozszerzenie nie jest powiązane z firmą Google ani przez nią zatwierdzone czy sponsorowane.

================================================================================

## Czech (cs)

Skrývá tlačítka Upgrade a Ask Gemini v Gmailu, na Disku Google, v Dokumentech, Tabulkách a Prezentacích. Každé tlačítko má vlastní přepínač, takže si můžete nechat ta, která používáte.

#### Co skryje

- Upgrade: samotné tlačítko a banner s nabídkou předplatného v Dokumentech.
- Ask Gemini: samotné tlačítko, akce AI pro soubory na Disku, nabídka Gemini v Dokumentech a Tabulkách a také položka Analyze with Gemini v Tabulkách.
- Suggest file moves: návrh nad seznamem souborů na Mém disku a ve složkách.
- Ask YouTube: tlačítko vedle vyhledávání a také Ask pod videi ve verzi webu pro počítače.

#### Jak to funguje

- Funguje hned po instalaci, a to i na kartách, které už máte otevřené.
- Šipka vedle přepínače ukáže, co se kde skryje.
- Vypněte nahoře „Skrývat tlačítka“ a všechna tlačítka se vrátí. Když volbu znovu zapnete, skryjí se stejná jako předtím.
- Dva weby jsou volitelné. Zaškrtněte „Kalendář“ nebo zapněte „Ask YouTube“ a prohlížeč vás požádá o povolení přístupu.
- Rozhraní je k dispozici ve 40 jazycích.

#### Oprávnění

- Úložiště uchovává vaše nastavení a stav samotného rozšíření ve vašem zařízení.
- Spouštění skriptů zajišťuje, že rozšíření funguje i na kartách, které už jsou otevřené.
- Přístup k mail.google.com, drive.google.com a docs.google.com rozšíření potřebuje, aby tlačítka našlo.
- O přístup ke calendar.google.com a k www.youtube.com rozšíření požádá až ve chvíli, kdy tam zapnete skrývání. Když Kalendář vypnete, rozšíření přístup k němu ztratí. Přístup k YouTube mu zůstane, dokud ho neodeberete v nastavení rozšíření v prohlížeči.

#### Soukromí

Žádný účet, žádná analytika, žádný sběr dat, žádné síťové požadavky. Rozšíření hledá tlačítka přímo ve vašem zařízení. Zásady ochrany osobních údajů: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Zdarma a s otevřeným zdrojovým kódem: https://github.com/maximtop/hide-gmail-upgrade-button

Toto rozšíření není nijak spojeno se společností Google ani jí není schváleno či sponzorováno.

================================================================================

## Slovak (sk)

Skrýva tlačidlá Upgrade a Ask Gemini v Gmaile, na Disku Google a v Dokumentoch, Tabuľkách a Prezentáciách. Každé tlačidlo má vlastný prepínač, takže si môžete nechať tie, ktoré používate.

#### Čo skryje

- Upgrade: samotné tlačidlo a banner s ponukou predplatného v Dokumentoch.
- Ask Gemini: samotné tlačidlo, akcie AI pre súbory na Disku, ponuka Gemini v Dokumentoch a Tabuľkách a tiež položka Analyze with Gemini v Tabuľkách.
- Suggest file moves: návrh nad zoznamom súborov v Mojom disku a v priečinkoch.
- Ask YouTube: tlačidlo vedľa vyhľadávania a tiež Ask pod videami vo verzii webu pre počítače.

#### Ako to funguje

- Funguje hneď po inštalácii, a to aj v kartách, ktoré už máte otvorené.
- Šípka vedľa prepínača ukáže, čo sa kde skryje.
- Vypnite hore „Skrývať tlačidlá“ a všetky tlačidlá sa vrátia. Keď túto možnosť znova zapnete, skryjú sa tie isté ako predtým.
- Dva weby sú voliteľné. Začiarknite „Kalendár“ alebo zapnite „Ask YouTube“ a prehliadač vás požiada o povolenie prístupu.
- Rozhranie je dostupné v 40 jazykoch.

#### Povolenia

- Úložisko uchováva vaše nastavenia a stav samotného rozšírenia vo vašom zariadení.
- Spúšťanie skriptov zaisťuje, že rozšírenie funguje aj v kartách, ktoré sú už otvorené.
- Prístup k mail.google.com, drive.google.com a docs.google.com rozšírenie potrebuje, aby tlačidlá našlo.
- O prístup ku calendar.google.com a k www.youtube.com rozšírenie požiada až vo chvíli, keď tam zapnete skrývanie. Keď Kalendár vypnete, rozšírenie k nemu stratí prístup. Prístup k YouTube mu zostane, kým ho neodoberiete v nastaveniach rozšírenia v prehliadači.

#### Súkromie

Žiadny účet, žiadna analytika, žiadny zber údajov, žiadne sieťové požiadavky. Rozšírenie hľadá tlačidlá priamo vo vašom zariadení. Zásady ochrany osobných údajov: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Zadarmo a s otvoreným zdrojovým kódom: https://github.com/maximtop/hide-gmail-upgrade-button

Toto rozšírenie nie je nijako spojené so spoločnosťou Google ani ňou nie je schválené či sponzorované.

================================================================================

## Hungarian (hu)

Elrejti az Upgrade és az Ask Gemini gombot a Gmailben, a Google Drive-ban, a Dokumentumokban, a Táblázatokban és a Diákban. Minden gombnak saját kapcsolója van, így megtarthatja azokat, amelyeket használ.

#### Mit rejt el?

- Upgrade: maga a gomb és az előfizetést hirdető sáv a Dokumentumokban.
- Ask Gemini: maga a gomb, a fájlokhoz kínált AI-műveletek a Drive-ban, a Gemini menü a Dokumentumokban és a Táblázatokban, valamint az Analyze with Gemini menüpont a Táblázatokban.
- Suggest file moves: a fájlok fölötti javaslat a Saját meghajtón és a mappákban.
- Ask YouTube: a keresőmező melletti gomb, valamint a videók alatti Ask gomb az asztali webhelyen.

#### Hogyan működik?

- A telepítés után azonnal működik, a már megnyitott lapokon is.
- A kapcsoló melletti nyíl megmutatja, mi tűnik el, és honnan.
- Kapcsolja ki fent a „Gombok elrejtése” lehetőséget, és minden gomb visszatér. Ha újra bekapcsolja, ismét ugyanazok a gombok tűnnek el.
- Két webhely opcionális. Jelölje be a „Naptár” négyzetet, vagy kapcsolja be az „Ask YouTube” lehetőséget, és a böngésző engedélyt kér a hozzáféréshez.
- A felület 40 nyelven érhető el.

#### Engedélyek

- Tárhely: az Ön beállításait és a bővítmény saját állapotadatait az eszközén őrzi meg.
- Szkriptek futtatása: a már megnyitott lapokon is működésbe hozza a bővítményt.
- Hozzáférés a mail.google.com, a drive.google.com és a docs.google.com webhelyhez: a gombok megtalálásához szükséges.
- Hozzáférés a calendar.google.com és a www.youtube.com webhelyhez: a bővítmény csak akkor kéri, ha Ön ott is bekapcsolja az elrejtést. A Naptár kikapcsolásával a hozzáférés is megszűnik. A YouTube-hozzáférés viszont megmarad, amíg vissza nem vonja a böngésző bővítménybeállításaiban.

#### Adatvédelem

Nincs fiók, nincs analitika, nincs adatgyűjtés, nincsenek hálózati kérések. A bővítmény közvetlenül az Ön eszközén keresi meg a gombokat. Adatvédelmi irányelvek: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Ingyenes és nyílt forráskódú: https://github.com/maximtop/hide-gmail-upgrade-button

Ez a bővítmény nem áll kapcsolatban a Google-lal, a Google nem ajánlja és nem szponzorálja.

================================================================================

## Romanian (ro)

Ascunde butoanele Upgrade și Ask Gemini din Gmail, Google Drive, Documente, Foi de calcul și Prezentări. Fiecare buton are propriul comutator, așa că le poți păstra pe cele pe care le folosești.

#### Ce ascunde

- Upgrade: butonul propriu-zis și bannerul cu oferta de abonament din Documente.
- Ask Gemini: butonul propriu-zis, acțiunile AI pentru fișierele din Drive, meniul Gemini din Documente și Foi de calcul, precum și opțiunea Analyze with Gemini din Foi de calcul.
- Suggest file moves: sugestia de deasupra fișierelor din Contul meu Drive și din dosare.
- Ask YouTube: butonul de lângă caseta de căutare și Ask de sub videoclipuri, în versiunea site-ului pentru computer.

#### Cum funcționează

- Funcționează imediat după instalare, chiar și în filele deja deschise.
- Săgeata de lângă un comutator îți arată ce ascunde acesta și unde.
- Dezactivează opțiunea „Ascunde butoanele” din partea de sus ca să readuci toate butoanele. Activeaz-o din nou ca să le ascunzi pe aceleași.
- Două site-uri sunt opționale. Bifează „Calendar” sau activează „Ask YouTube”, iar browserul îți va cere să permiți accesul.
- Interfața este disponibilă în 40 de limbi.

#### Permisiuni

- Stocare: păstrează pe dispozitivul tău opțiunile alese și starea internă a extensiei.
- Executarea de scripturi: activează extensia în filele deja deschise.
- Acces la mail.google.com, drive.google.com și docs.google.com: necesar pentru a găsi butoanele.
- Acces la calendar.google.com și www.youtube.com: este cerut doar când activezi ascunderea butoanelor pe aceste site-uri. Când dezactivezi opțiunea Calendar, accesul este retras. Accesul la YouTube rămâne însă activ până când îl elimini din setările extensiei din browser.

#### Confidențialitate

Fără cont, fără instrumente de analiză, fără colectare de date, fără solicitări de rețea. Extensia caută butoanele direct pe dispozitivul tău. Politica de confidențialitate: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Gratuită și cu cod sursă deschis: https://github.com/maximtop/hide-gmail-upgrade-button

Extensia nu este afiliată cu Google și nici aprobată sau sponsorizată de această companie.

================================================================================

## Bulgarian (bg)

Скрива бутоните Upgrade и Ask Gemini в Gmail, Google Диск, Документи, Таблици и Презентации. Всеки бутон си има превключвател, така че можете да оставите тези, които използвате.

#### Какво скрива

- Upgrade: самият бутон, а в Документи и банерът с предложение за абонамент.
- Ask Gemini: самият бутон, действията с AI за файлове в Диск, менюто Gemini в Документи и Таблици, както и командата Analyze with Gemini в Таблици.
- Suggest file moves: предложението над файловете в „Моят диск“ и в папките.
- Ask YouTube: бутонът до полето за търсене и бутонът Ask под видеоклиповете в настолната версия на сайта.

#### Как работи

- Работи веднага след инсталирането, дори във вече отворените раздели.
- Стрелката до превключвателя показва какво се скрива и къде.
- Изключете „Скриване на бутони“ най-горе, за да върнете всички бутони. Включете го отново, за да скриете същите.
- Още два сайта са по избор. Отметнете „Календар“ или включете „Ask YouTube“ и браузърът ще поиска разрешение за достъп.
- Интерфейсът е достъпен на 40 езика.

#### Разрешения

- Хранилището пази на вашето устройство избора ви и данните, нужни на самото разширение.
- Изпълнението на скриптове задейства разширението във вече отворените раздели.
- Достъпът до mail.google.com, drive.google.com и docs.google.com е нужен, за да може разширението да открие бутоните.
- Достъпът до calendar.google.com и www.youtube.com се иска само когато включите скриването там. Ако изключите Календар, достъпът до него се отнема. Достъпът до YouTube остава, докато не го премахнете от настройките на разширението в браузъра.

#### Поверителност

Без акаунт, без инструменти за анализ, без събиране на данни, без мрежови заявки. Разширението търси бутоните директно на вашето устройство. Политика за поверителност: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Безплатно и с отворен код: https://github.com/maximtop/hide-gmail-upgrade-button

Това разширение не е свързано с Google и не е одобрено или спонсорирано от компанията.

================================================================================

## Greek (el)

Κρύβει τα κουμπιά Upgrade και Ask Gemini στο Gmail, στο Google Drive, στα Έγγραφα, στα Υπολογιστικά φύλλα και στις Παρουσιάσεις. Κάθε κουμπί έχει τον δικό του διακόπτη, οπότε μπορείτε να κρατήσετε όσα χρησιμοποιείτε.

#### Τι κρύβει

- Upgrade: το ίδιο το κουμπί και, στα Έγγραφα, το banner συνδρομής.
- Ask Gemini: το ίδιο το κουμπί, οι ενέργειες AI για αρχεία στο Drive, το μενού Gemini στα Έγγραφα και στα Υπολογιστικά φύλλα, καθώς και το Analyze with Gemini στα Υπολογιστικά φύλλα.
- Suggest file moves: η πρόταση πάνω από τα αρχεία στο «Drive μου» και στους φακέλους.
- Ask YouTube: το κουμπί δίπλα στην αναζήτηση και το Ask κάτω από τα βίντεο, στον ιστότοπο για υπολογιστές.

#### Πώς λειτουργεί

- Λειτουργεί αμέσως μετά την εγκατάσταση, ακόμη και στις καρτέλες που είναι ήδη ανοιχτές.
- Το βέλος δίπλα σε κάθε διακόπτη δείχνει τι κρύβεται και πού.
- Απενεργοποιήστε την «Απόκρυψη κουμπιών» στο επάνω μέρος για να εμφανιστούν ξανά όλα τα κουμπιά. Ενεργοποιήστε την πάλι για να κρυφτούν τα ίδια.
- Δύο ακόμη ιστότοποι είναι προαιρετικοί. Επιλέξτε «Ημερολόγιο» ή ενεργοποιήστε το «Ask YouTube» και το πρόγραμμα περιήγησης θα σας ζητήσει να επιτρέψετε την πρόσβαση.
- Το περιβάλλον της επέκτασης είναι διαθέσιμο σε 40 γλώσσες.

#### Άδειες

- Αποθήκευση: οι επιλογές σας και η κατάσταση της επέκτασης μένουν στη συσκευή σας.
- Εκτέλεση σεναρίων: η επέκταση ενεργοποιείται και στις καρτέλες που είναι ήδη ανοιχτές.
- Πρόσβαση στα mail.google.com, drive.google.com και docs.google.com: χρειάζεται για να βρίσκει η επέκταση τα κουμπιά.
- Πρόσβαση στα calendar.google.com και www.youtube.com: ζητείται μόνο όταν ενεργοποιείτε την απόκρυψη εκεί. Αν απενεργοποιήσετε το Ημερολόγιο, η πρόσβαση σε αυτό ανακαλείται. Η πρόσβαση στο YouTube παραμένει μέχρι να την καταργήσετε από τις ρυθμίσεις της επέκτασης στο πρόγραμμα περιήγησης.

#### Απόρρητο

Χωρίς λογαριασμό, χωρίς εργαλεία ανάλυσης, χωρίς συλλογή δεδομένων, χωρίς αιτήματα δικτύου. Η επέκταση εντοπίζει τα κουμπιά απευθείας στη συσκευή σας. Πολιτική απορρήτου: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Δωρεάν και ανοιχτού κώδικα: https://github.com/maximtop/hide-gmail-upgrade-button

Αυτή η επέκταση δεν συνδέεται με την Google, ούτε εγκρίνεται ή χορηγείται από αυτήν.

================================================================================

## Ukrainian (uk)

Приховує кнопки Upgrade і Ask Gemini в Gmail, Google Диску, Документах, Таблицях і Презентаціях. Кожна кнопка має свій перемикач, тож потрібні можна залишити.

#### Що приховує розширення

- Upgrade: сама кнопка, а в Документах ще й банер із пропозицією підписки.
- Ask Gemini: сама кнопка, дії ШІ з файлами на Диску, меню Gemini в Документах і Таблицях, а також команда Analyze with Gemini в Таблицях.
- Suggest file moves: підказка над списком файлів у «Моєму диску» та в папках.
- Ask YouTube: кнопка поруч із полем пошуку й кнопка Ask під відео у версії сайту для комп’ютера.

#### Як це працює

- Працює одразу після встановлення, навіть у вже відкритих вкладках.
- Стрілка поруч із перемикачем показує, що й де приховується.
- Щоб повернути всі кнопки, вимкніть «Приховувати кнопки» вгорі. Увімкніть знову, щоб приховати ті самі.
- Ще два сайти — за бажанням. Позначте «Календар» або ввімкніть «Ask YouTube», і браузер попросить дозволити доступ.
- Інтерфейс доступний 40 мовами.

#### Дозволи

- Сховище — щоб зберігати на пристрої ваш вибір і службові дані розширення.
- Виконання скриптів — щоб розширення запрацювало у вже відкритих вкладках.
- Доступ до mail.google.com, drive.google.com і docs.google.com — щоб знаходити кнопки.
- Доступ до calendar.google.com і www.youtube.com розширення просить, лише коли ви вмикаєте приховування кнопок на цих сайтах. Якщо вимкнути Календар, доступ до нього зникне. Доступ до YouTube залишається, доки ви не скасуєте його в налаштуваннях розширення в браузері.

#### Конфіденційність

Без облікового запису, без аналітики, без збору даних, без мережевих запитів. Розширення шукає кнопки просто на вашому пристрої. Політика конфіденційності: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Безкоштовно, з відкритим кодом: https://github.com/maximtop/hide-gmail-upgrade-button

Це розширення не пов’язане з компанією Google, не схвалене й не спонсороване нею.

================================================================================

## Croatian (hr)

Skriva gumbe Upgrade i Ask Gemini u Gmailu, na Google disku te u Dokumentima, Tablicama i Prezentacijama. Svaki gumb ima svoj prekidač pa možete zadržati one koje koristite.

#### Što skriva

- Upgrade: sam gumb i natpis s ponudom pretplate u Dokumentima.
- Ask Gemini: sam gumb, AI radnje za datoteke na Disku, izbornik Gemini u Dokumentima i Tablicama te stavka Analyze with Gemini u Tablicama.
- Suggest file moves: prijedlog iznad popisa datoteka na Mojem disku i u mapama.
- Ask YouTube: gumb pokraj polja za pretraživanje te Ask ispod videozapisa na web-lokaciji za računala.

#### Kako funkcionira

- Radi odmah nakon instalacije, čak i na karticama koje su već otvorene.
- Strelica pokraj prekidača pokazuje što se skriva i gdje.
- Isključite „Sakrij gumbe” na vrhu i svi će se gumbi vratiti. Kad tu opciju ponovno uključite, sakrit će se isti gumbi kao prije.
- Dvije su web-lokacije neobavezne. Označite „Kalendar” ili uključite „Ask YouTube” i preglednik će zatražiti da dopustite pristup.
- Sučelje je dostupno na 40 jezika.

#### Dopuštenja

- Pohrana na uređaju čuva vaše postavke i stanje samog proširenja.
- Izvršavanje skripti omogućuje proširenju da radi i na karticama koje su već otvorene.
- Pristup adresama mail.google.com, drive.google.com i docs.google.com potreban je kako bi proširenje pronašlo gumbe.
- Pristup adresama calendar.google.com i www.youtube.com proširenje će zatražiti tek kad ondje uključite skrivanje. Kad isključite Kalendar, proširenje mu više nema pristup. Pristup YouTubeu ostaje dok ga ne uklonite u postavkama proširenja u pregledniku.

#### Privatnost

Bez računa, bez analitike, bez prikupljanja podataka, bez mrežnih zahtjeva. Proširenje traži gumbe izravno na vašem uređaju. Pravila o privatnosti: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Besplatno i otvorenog koda: https://github.com/maximtop/hide-gmail-upgrade-button

Ovo proširenje nije povezano s Googleom niti ga Google podržava ili sponzorira.

================================================================================

## Slovenian (sl)

Skrije gumba Upgrade in Ask Gemini v Gmailu, Google Drivu, Dokumentih, Preglednicah in Predstavitvah. Vsak gumb ima svoje stikalo, zato lahko obdržite tiste, ki jih uporabljate.

#### Kaj skrije

- Upgrade: sam gumb in pasica s ponudbo naročnine v Dokumentih.
- Ask Gemini: sam gumb, dejanja z umetno inteligenco za datoteke v Drivu, meni Gemini v Dokumentih in Preglednicah ter ukaz Analyze with Gemini v Preglednicah.
- Suggest file moves: predlog nad seznamom datotek v Mojem disku in mapah.
- Ask YouTube: gumb ob iskalnem polju in Ask pod videoposnetki v različici spletnega mesta za računalnike.

#### Kako deluje

- Deluje takoj po namestitvi, tudi v zavihkih, ki so že odprti.
- Puščica ob stikalu pokaže, kaj se skrije in kje.
- Izklopite »Skrij gumbe« na vrhu in vsi gumbi se bodo vrnili. Ko to možnost znova vklopite, se skrijejo isti kot prej.
- Dve spletni mesti sta neobvezni. Označite »Koledar« ali vklopite »Ask YouTube« in brskalnik vas bo vprašal, ali dovolite dostop.
- Vmesnik je na voljo v 40 jezikih.

#### Dovoljenja

- Shramba v napravi hrani vaše nastavitve in stanje same razširitve.
- Izvajanje skriptov omogoča, da razširitev deluje tudi v zavihkih, ki so že odprti.
- Dostop do mail.google.com, drive.google.com in docs.google.com je potreben, da razširitev najde gumbe.
- Za dostop do calendar.google.com in www.youtube.com razširitev zaprosi šele, ko tam vklopite skrivanje. Ko izklopite Koledar, razširitev izgubi dostop do njega. Dostop do YouTuba ostane, dokler ga ne odvzamete v nastavitvah razširitve v brskalniku.

#### Zasebnost

Brez računa, brez analitike, brez zbiranja podatkov, brez omrežnih zahtev. Razširitev išče gumbe kar v vaši napravi. Pravilnik o zasebnosti: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Brezplačno in z odprto kodo: https://github.com/maximtop/hide-gmail-upgrade-button

Ta razširitev ni povezana z Googlom, Google je ne podpira in ne sponzorira.

================================================================================

## Serbian (sr)

Скрива дугмад Upgrade и Ask Gemini у Gmail-у, Google диску, Документима, Табелама и Презентацијама. Свако дугме има свој прекидач, па можете да задржите оно што користите.

#### Шта се скрива

- Upgrade: истоимено дугме, а у Документима и банер за претплату.
- Ask Gemini: истоимено дугме, AI радње за фајлове на Диску, мени Gemini у Документима и Табелама, као и ставка Analyze with Gemini у Табелама.
- Suggest file moves: предлог изнад фајлова на Мом диску и у фолдерима.
- Ask YouTube: дугме поред поља за претрагу и дугме Ask испод видео снимака у верзији сајта за рачунаре.

#### Како функционише

- Ради одмах после инсталације, чак и на картицама које су већ отворене.
- Стрелица поред прекидача показује шта се скрива и где.
- Искључите „Сакривај дугмад“ на врху да бисте вратили сву дугмад. Укључите поново и сакриће се иста као пре.
- Још два сајта су по избору. Означите „Календар“ или укључите „Ask YouTube“ и прегледач ће затражити да дозволите приступ.
- Интерфејс је доступан на 40 језика.

#### Дозволе

- Складиште на вашем уређају чува ваш избор и податке потребне самом додатку.
- Скрипте примењују додатак и на картице које су већ отворене.
- Приступ сајтовима mail.google.com, drive.google.com и docs.google.com потребан је да би додатак пронашао дугмад.
- Приступ сајтовима calendar.google.com и www.youtube.com тражи се само када на њима укључите скривање дугмади. Када искључите Календар, приступ том сајту се укида. Приступ YouTube-у остаје док га не уклоните у подешавањима додатка у прегледачу.

#### Приватност

Без налога, без аналитике, без прикупљања података, без мрежних захтева. Додатак тражи дугмад директно на вашем уређају. Политика приватности: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Бесплатан додатак отвореног кода: https://github.com/maximtop/hide-gmail-upgrade-button

Овај додатак није повезан са компанијом Google, нити га она подржава или спонзорише.

================================================================================

## Lithuanian (lt)

Paslepia mygtukus „Upgrade“ ir „Ask Gemini“ sistemoje „Gmail“, „Google“ diske, Dokumentuose, Skaičiuoklėse ir Skaidrėse. Kiekvienas mygtukas turi atskirą jungiklį, todėl galite pasilikti tuos, kuriais naudojatės.

#### Kas paslepiama

- „Upgrade“: pats mygtukas ir prenumeratos reklamjuostė Dokumentuose.
- „Ask Gemini“: pats mygtukas, DI veiksmai su failais Diske, „Gemini“ meniu Dokumentuose ir Skaičiuoklėse, taip pat „Analyze with Gemini“ Skaičiuoklėse.
- „Suggest file moves“: pasiūlymas virš failų Mano Diske ir aplankuose.
- „Ask YouTube“: mygtukas šalia paieškos laukelio ir „Ask“ po vaizdo įrašais svetainės versijoje kompiuteriams.

#### Kaip tai veikia

- Veikia iškart įdiegus, net ir jau atidarytuose skirtukuose.
- Rodyklė šalia jungiklio parodo, kas ir kur paslepiama.
- Norėdami susigrąžinti visus mygtukus, viršuje išjunkite „Slėpti mygtukus“. Įjungus iš naujo, bus paslėpti tie patys.
- Dvi svetainės neprivalomos. Pažymėjus „Kalendorius“ arba įjungus „Ask YouTube“, naršyklė paprašys leisti prieigą.
- Sąsaja išversta į 40 kalbų.

#### Leidimai

- Saugykla: kad jūsų pasirinkimai ir paties plėtinio būsena išliktų jūsų įrenginyje.
- Scenarijų vykdymas: kad plėtinys veiktų ir jau atidarytuose skirtukuose.
- Prieiga prie mail.google.com, drive.google.com ir docs.google.com: kad plėtinys rastų mygtukus.
- Prieiga prie calendar.google.com ir www.youtube.com: jos prašoma tik tada, kai ten įjungiate slėpimą. Išjungus Kalendorių, plėtinys netenka prieigos prie jo. Prieiga prie „YouTube“ lieka, kol ją pašalinsite naršyklės plėtinių nustatymuose.

#### Privatumas

Jokios paskyros, jokios analitikos, jokio duomenų rinkimo, jokių tinklo užklausų. Plėtinys mygtukų ieško tiesiai jūsų įrenginyje. Privatumo politika: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Nemokamas atvirojo kodo plėtinys: https://github.com/maximtop/hide-gmail-upgrade-button

Šis plėtinys nesusijęs su bendrove „Google“, jos nepatvirtintas ir neremiamas.

================================================================================

## Turkish (tr)

Gmail, Google Drive, Dokümanlar, E‑Tablolar ve Slaytlar’daki Upgrade ve Ask Gemini düğmelerini gizler. Her düğmenin ayrı bir açma/kapatma anahtarı var, böylece kullandıklarınızı yerinde bırakabilirsiniz.

#### Neleri gizler

- Upgrade: düğmenin kendisi ve Dokümanlar’daki abonelik banner’ı.
- Ask Gemini: düğmenin kendisi, Drive’daki dosyalar için yapay zeka işlemleri, Dokümanlar ve E‑Tablolar’daki Gemini menüsü ve E‑Tablolar’daki Analyze with Gemini komutu.
- Suggest file moves: Drive’ım sayfasında ve klasörlerde dosyalarınızın üstünde çıkan öneri.
- Ask YouTube: masaüstü sitesinde arama kutusunun yanındaki düğme ve videoların altındaki Ask düğmesi.

#### Nasıl çalışır

- Yüklenir yüklenmez çalışır, zaten açık olan sekmelerde bile.
- Her anahtarın yanındaki ok, neyin nerede gizlendiğini gösterir.
- Tüm düğmeleri geri getirmek için üstteki “Düğmeleri gizle” anahtarını kapatın. Aynı düğmeleri yeniden gizlemek için tekrar açın.
- İki site isteğe bağlıdır. “Takvim” kutusunu işaretlediğinizde veya “Ask YouTube” anahtarını açtığınızda tarayıcınız erişim izni ister.
- Arayüz 40 dilde kullanılabilir.

#### İzinler

- Depolama: seçimlerinizi ve uzantının kendi durumunu cihazınızda saklar.
- Komut dosyası çalıştırma: uzantının zaten açık olan sekmelerde de çalışmasını sağlar.
- mail.google.com, drive.google.com ve docs.google.com erişimi, düğmeleri bulmak için gereklidir.
- calendar.google.com ve www.youtube.com erişimi yalnızca bu sitelerde gizlemeyi açtığınızda istenir. Takvim’i kapattığınızda bu siteye erişim de kaldırılır. YouTube erişimi ise siz tarayıcınızın uzantı ayarlarından kaldırana kadar sürer.

#### Gizlilik

Hesap yok, kullanım analizi yok, veri toplama yok, ağ isteği yok. Uzantı, düğmeleri doğrudan cihazınızda arar. Gizlilik politikası: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Ücretsiz ve açık kaynaklı: https://github.com/maximtop/hide-gmail-upgrade-button

Bu uzantı Google ile bağlantılı değildir, Google tarafından onaylanmamıştır ve Google’ın sponsorluğunda değildir.

================================================================================

## Arabic (ar)

تخفي هذه الإضافة زرّي Upgrade وAsk Gemini في Gmail وGoogle Drive والمستندات وجداول البيانات والعروض التقديمية. ولكل زر مفتاح تبديل خاص به، فيمكنك الإبقاء على الأزرار التي تستخدمها.

#### ما تخفيه الإضافة

- ‏Upgrade: الزر نفسه وإعلان الاشتراك الذي يظهر في المستندات.
- ‏Ask Gemini: الزر نفسه، وإجراءات الذكاء الاصطناعي للملفات في Drive، وقائمة Gemini في المستندات وجداول البيانات، وخيار Analyze with Gemini في جداول البيانات.
- ‏Suggest file moves: الاقتراح الذي يظهر فوق الملفات في «ملفاتي» وفي المجلدات.
- ‏Ask YouTube: الزر المجاور لحقل البحث وزر Ask أسفل الفيديوهات، في نسخة الكمبيوتر من الموقع.

#### طريقة العمل

- تعمل الإضافة فور تثبيتها، حتى في علامات التبويب المفتوحة مسبقًا.
- يوضّح السهم بجوار كل مفتاح ما الذي يُخفى وأين.
- أوقِف «إخفاء الأزرار» في الأعلى لتعود كل الأزرار، وفعّله من جديد لإخفاء ما كان مخفيًا منها.
- هناك موقعان اختياريان. حدّد خيار «التقويم» أو فعّل «Ask YouTube»، وسيطلب منك المتصفح السماح بالوصول.
- الواجهة متاحة بـ 40 لغة.

#### الأذونات

- التخزين: يحفظ اختياراتك وحالة الإضافة نفسها على جهازك.
- تنفيذ النصوص البرمجية: يتيح للإضافة العمل في علامات التبويب المفتوحة مسبقًا.
- الوصول إلى mail.google.com وdrive.google.com وdocs.google.com ضروري للعثور على الأزرار.
- لا يُطلب الوصول إلى calendar.google.com وwww.youtube.com إلا عند تفعيل الإخفاء فيهما. وعند إيقافه في التقويم، يُلغى الوصول إليه. أما الوصول إلى YouTube فيبقى إلى أن تزيله من إعدادات الإضافة في متصفحك.

#### الخصوصية

لا حساب ولا تحليلات ولا جمع بيانات ولا طلبات شبكة. تبحث الإضافة عن الأزرار على جهازك مباشرةً. سياسة الخصوصية: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

مجانية ومفتوحة المصدر: https://github.com/maximtop/hide-gmail-upgrade-button

هذه الإضافة غير تابعة لشركة Google ولا تحظى باعتمادها أو رعايتها.

================================================================================

## Hebrew (he)

התוסף מסתיר את הכפתורים Upgrade ו‑Ask Gemini ב‑Gmail, ב‑Google Drive, ב‑Docs, ב‑Sheets וב‑Slides. לכל כפתור יש מתג משלו, כך שאפשר להשאיר את אלה שאתם משתמשים בהם.

#### מה התוסף מסתיר

- ‏Upgrade: הכפתור עצמו והבאנר ב‑Docs שמציע לרכוש מינוי.
- ‏Ask Gemini: הכפתור עצמו, פעולות ה‑AI לקבצים ב‑Drive, תפריט Gemini ב‑Docs וב‑Sheets והאפשרות Analyze with Gemini ב‑Sheets.
- ‏Suggest file moves: ההצעה שמופיעה מעל הקבצים ב״האחסון שלי״ ובתיקיות.
- ‏Ask YouTube: הכפתור שליד החיפוש והכפתור Ask שמתחת לסרטונים, בגרסת האתר למחשב.

#### איך זה עובד

- התוסף פועל מיד אחרי ההתקנה, גם בכרטיסיות שכבר פתוחות.
- החץ שליד כל מתג מראה מה מוסתר ואיפה.
- כבו את ״הסתרת כפתורים״ למעלה כדי להחזיר את כל הכפתורים. הפעילו שוב כדי להסתיר את אותם הכפתורים.
- שני אתרים הם אופציונליים. סמנו את ״יומן״ או הפעילו את ״Ask YouTube״, והדפדפן יבקש לאשר גישה.
- הממשק זמין ב‑40 שפות.

#### הרשאות

- אחסון: הבחירות שלכם ומצב התוסף עצמו נשמרים במכשיר שלכם.
- הפעלת סקריפטים: מאפשרת לתוסף לפעול גם בכרטיסיות שכבר פתוחות.
- הגישה אל mail.google.com,‏ drive.google.com ו‑docs.google.com דרושה כדי למצוא את הכפתורים.
- גישה אל calendar.google.com ואל www.youtube.com מתבקשת רק כשאתם מפעילים שם את ההסתרה. כיבוי ההסתרה ביומן מבטל גם את הגישה אליו. הגישה ל‑YouTube נשארת עד שתסירו אותה בהגדרות התוסף בדפדפן.

#### פרטיות

בלי חשבון, בלי ניתוח נתוני שימוש, בלי איסוף נתונים, בלי בקשות רשת. התוסף מחפש את הכפתורים ישירות במכשיר שלכם. מדיניות פרטיות: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

חינמי ובקוד פתוח: https://github.com/maximtop/hide-gmail-upgrade-button

תוסף זה אינו קשור ל‑Google, אינו מאושר על ידה ואינו בחסותה.

================================================================================

## Persian (fa)

این افزونه دکمه‌های Upgrade و Ask Gemini را در Gmail،‏ Google Drive، سندنگار، کاربرگ‌نگار و اسلایدنگار پنهان می‌کند. هر دکمه یک کلید روشن/خاموش جداگانه دارد، پس می‌توانید هرکدام را که از آن استفاده می‌کنید نگه دارید.

#### چه چیزهایی را پنهان می‌کند

- ‏Upgrade: خود دکمه و بنر خرید اشتراک در سندنگار.
- ‏Ask Gemini: خود دکمه، کنش‌های هوش مصنوعی برای فایل‌های Drive، منوی Gemini در سندنگار و کاربرگ‌نگار، و گزینهٔ Analyze with Gemini در کاربرگ‌نگار.
- ‏Suggest file moves: پیشنهادی که در «درایو من» و پوشه‌ها بالای فایل‌هایتان نشان داده می‌شود.
- ‏Ask YouTube: دکمهٔ کنار کادر جست‌وجو و دکمهٔ Ask زیر ویدیوها، در نسخهٔ رایانه‌ای سایت.

#### چطور کار می‌کند

- بلافاصله بعد از نصب کار می‌کند، حتی در زبانه‌هایی که از قبل باز بوده‌اند.
- پیکان کنار هر کلید نشان می‌دهد چه چیزی کجا پنهان می‌شود.
- کلید «پنهان کردن دکمه‌ها» را در بالا خاموش کنید تا همهٔ دکمه‌ها برگردند. دوباره روشنش کنید تا همان دکمه‌ها پنهان شوند.
- دو سایت اختیاری‌اند. کنار «تقویم» تیک بزنید یا «Ask YouTube» را روشن کنید تا مرورگر از شما اجازهٔ دسترسی بخواهد.
- رابط کاربری به ۴۰ زبان در دسترس است.

#### مجوزها

- ذخیره‌سازی: انتخاب‌های شما و وضعیت خود افزونه را روی دستگاهتان نگه می‌دارد.
- اجرای اسکریپت: افزونه را در زبانه‌هایی که از قبل باز بوده‌اند هم فعال می‌کند.
- دسترسی به mail.google.com،‏ drive.google.com و docs.google.com برای پیدا کردن دکمه‌ها لازم است.
- دسترسی به calendar.google.com و www.youtube.com فقط وقتی درخواست می‌شود که پنهان‌سازی را در آن‌ها روشن کنید. با خاموش کردن تقویم، دسترسی به آن هم لغو می‌شود. دسترسی به YouTube باقی می‌ماند تا وقتی خودتان آن را از تنظیمات افزونه در مرورگر حذف کنید.

#### حریم خصوصی

بدون حساب کاربری، بدون تحلیل آماری، بدون جمع‌آوری داده، بدون درخواست شبکه. افزونه مستقیماً روی دستگاه خودتان دنبال دکمه‌ها می‌گردد. سیاست حفظ حریم خصوصی: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

رایگان و متن‌باز: https://github.com/maximtop/hide-gmail-upgrade-button

این افزونه وابسته به Google نیست و تأیید یا حمایت مالی Google را هم ندارد.

================================================================================

## Hindi (hi)

यह एक्सटेंशन Gmail, Google Drive, Docs, Sheets और Slides में Upgrade और Ask Gemini बटन छिपाता है। हर बटन का अपना स्विच है, इसलिए अपने काम के बटन आप रहने दे सकते हैं।

#### यह क्या-क्या छिपाता है

- Upgrade: यह बटन और साथ में Docs का सदस्यता वाला बैनर।
- Ask Gemini: यह बटन, Drive में फ़ाइलों के लिए एआई वाले विकल्प, Docs और Sheets में Gemini मेन्यू और Sheets में Analyze with Gemini विकल्प।
- Suggest file moves: “मेरी ड्राइव” और फ़ोल्डर में फ़ाइलों के ऊपर दिखने वाला सुझाव।
- Ask YouTube: डेस्कटॉप साइट पर खोज बॉक्स के बगल वाला बटन और वीडियो के नीचे वाला Ask बटन।

#### यह कैसे काम करता है

- इंस्टॉल होते ही काम शुरू कर देता है, पहले से खुले टैब में भी।
- हर स्विच के बगल वाला तीर दिखाता है कि क्या छिपता है और कहाँ।
- सभी बटन वापस लाने के लिए सबसे ऊपर “बटन छिपाएँ” को बंद करें। वही बटन फिर से छिपाने के लिए इसे दोबारा चालू करें।
- दो साइटें वैकल्पिक हैं। “Calendar” पर सही का निशान लगाने या “Ask YouTube” चालू करने पर आपका ब्राउज़र ऐक्सेस की अनुमति माँगेगा।
- इंटरफ़ेस 40 भाषाओं में उपलब्ध है।

#### अनुमतियाँ

- स्टोरेज: ताकि आपके चुने हुए विकल्प और एक्सटेंशन की स्थिति आपके डिवाइस पर सेव रहें।
- स्क्रिप्टिंग: ताकि एक्सटेंशन पहले से खुले टैब में भी काम करे।
- बटन ढूँढने के लिए mail.google.com, drive.google.com और docs.google.com का ऐक्सेस ज़रूरी है।
- calendar.google.com और www.youtube.com का ऐक्सेस तभी माँगा जाता है, जब आप वहाँ बटन छिपाना चालू करते हैं। Calendar को बंद करने पर उसका ऐक्सेस हट जाता है। YouTube का ऐक्सेस तब तक बना रहता है, जब तक आप उसे ब्राउज़र की एक्सटेंशन सेटिंग से हटा नहीं देते।

#### निजता

न कोई खाता, न एनालिटिक्स, न डेटा संग्रह, न नेटवर्क अनुरोध। एक्सटेंशन बटनों को सीधे आपके डिवाइस पर ही ढूँढता है। निजता नीति: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

मुफ़्त और ओपन सोर्स: https://github.com/maximtop/hide-gmail-upgrade-button

यह एक्सटेंशन Google से संबद्ध नहीं है और न ही Google इसका समर्थन करता है या इसे प्रायोजित करता है।

================================================================================

## Thai (th)

ซ่อนปุ่ม Upgrade และ Ask Gemini ใน Gmail, Google ไดรฟ์, เอกสาร, ชีต และสไลด์ แต่ละปุ่มมีสวิตช์แยกกัน ปุ่มไหนที่คุณใช้ก็ปล่อยไว้ตามเดิมได้

#### ซ่อนอะไรบ้าง

- Upgrade: ตัวปุ่มเองและแบนเนอร์ชวนสมัครสมาชิกในเอกสาร
- Ask Gemini: ตัวปุ่มเอง, คำสั่ง AI สำหรับไฟล์ในไดรฟ์, เมนู Gemini ในเอกสารและชีต และ Analyze with Gemini ในชีต
- Suggest file moves: คำแนะนำที่แสดงเหนือไฟล์ในไดรฟ์ของฉันและในโฟลเดอร์
- Ask YouTube: ปุ่มข้างช่องค้นหา และ Ask ใต้วิดีโอ บนเว็บไซต์แบบเดสก์ท็อป

#### วิธีใช้งาน

- ใช้งานได้ทันทีหลังติดตั้ง แม้ในแท็บที่เปิดอยู่แล้ว
- คลิกลูกศรข้างสวิตช์เพื่อดูว่าซ่อนอะไรและที่ไหนบ้าง
- ปิด “ซ่อนปุ่ม” ที่ด้านบนเพื่อให้ทุกปุ่มกลับมา เปิดอีกครั้งเพื่อซ่อนปุ่มชุดเดิม
- มีอีก 2 เว็บไซต์ที่เลือกเปิดใช้เพิ่มได้ เพียงเลือกช่อง “ปฏิทิน” หรือเปิด “Ask YouTube” แล้วเบราว์เซอร์จะขอสิทธิ์เข้าถึง
- อินเทอร์เฟซรองรับ 40 ภาษา

#### สิทธิ์ที่ใช้

- พื้นที่เก็บข้อมูล: เก็บตัวเลือกของคุณและสถานะของส่วนขยายเองไว้ในอุปกรณ์ของคุณ
- การเรียกใช้สคริปต์: ทำให้ส่วนขยายมีผลกับแท็บที่เปิดอยู่แล้ว
- การเข้าถึง mail.google.com, drive.google.com และ docs.google.com: จำเป็นต่อการค้นหาปุ่ม
- การเข้าถึง calendar.google.com และ www.youtube.com: ขอสิทธิ์เฉพาะเมื่อคุณเปิดการซ่อนปุ่มในเว็บไซต์เหล่านี้ เมื่อยกเลิกการเลือกช่อง “ปฏิทิน” สิทธิ์เข้าถึงนั้นจะถูกเพิกถอนด้วย ส่วนสิทธิ์เข้าถึง YouTube จะคงอยู่จนกว่าคุณจะนำออกในการตั้งค่าส่วนขยายของเบราว์เซอร์

#### ความเป็นส่วนตัว

ไม่ต้องมีบัญชี ไม่วิเคราะห์ข้อมูลการใช้งาน ไม่เก็บรวบรวมข้อมูล และไม่ส่งคำขอผ่านเครือข่าย การค้นหาปุ่มเกิดขึ้นในอุปกรณ์ของคุณเท่านั้น นโยบายความเป็นส่วนตัว: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

ฟรีและเป็นโอเพนซอร์ส: https://github.com/maximtop/hide-gmail-upgrade-button

ส่วนขยายนี้ไม่มีส่วนเกี่ยวข้องกับ Google และไม่ได้รับการรับรองหรือการสนับสนุนจาก Google

================================================================================

## Indonesian (id)

Menyembunyikan tombol Upgrade dan Ask Gemini di Gmail, Google Drive, Dokumen, Spreadsheet, dan Slide. Setiap tombol punya sakelar sendiri, jadi tombol yang Anda pakai bisa tetap ditampilkan.

#### Apa saja yang disembunyikan

- Upgrade: tombol itu sendiri dan banner langganan di Dokumen.
- Ask Gemini: tombol itu sendiri, tindakan AI untuk file di Drive, menu Gemini di Dokumen dan Spreadsheet, serta Analyze with Gemini di Spreadsheet.
- Suggest file moves: saran di atas daftar file Anda di Drive Saya dan di dalam folder.
- Ask YouTube: tombol di samping kolom penelusuran dan tombol Ask di bawah video, di situs desktop.

#### Cara kerjanya

- Langsung berfungsi setelah diinstal, bahkan di tab yang sudah terbuka.
- Panah di samping sakelar menunjukkan apa yang disembunyikan dan di mana.
- Matikan “Sembunyikan tombol” di bagian atas untuk menampilkan kembali semua tombol. Nyalakan lagi untuk menyembunyikan tombol yang sama.
- Ada dua situs opsional. Centang “Kalender” atau nyalakan “Ask YouTube”, lalu browser akan meminta izin akses.
- Antarmukanya tersedia dalam 40 bahasa.

#### Izin

- Penyimpanan dipakai untuk menyimpan pilihan Anda dan status ekstensi di perangkat Anda.
- Skrip dipakai untuk menerapkan ekstensi di tab yang sudah terbuka.
- Akses ke mail.google.com, drive.google.com, dan docs.google.com diperlukan untuk menemukan tombol-tombolnya.
- Akses ke calendar.google.com dan www.youtube.com hanya diminta saat Anda memilih untuk menyembunyikan tombol di sana. Jika centang Kalender dihapus, aksesnya ikut dicabut. Akses ke YouTube tetap berlaku sampai Anda mencabutnya lewat setelan ekstensi di browser.

#### Privasi

Tanpa akun, tanpa analitik, tanpa pengumpulan data, tanpa permintaan jaringan. Ekstensi mencari tombol langsung di perangkat Anda. Kebijakan privasi: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Gratis dan open source: https://github.com/maximtop/hide-gmail-upgrade-button

Ekstensi ini tidak berafiliasi dengan, didukung, atau disponsori oleh Google.

================================================================================

## Filipino (fil)

Itinatago nito ang mga button na Upgrade at Ask Gemini sa Gmail, Google Drive, Docs, Sheets, at Slides. May sariling switch ang bawat button, kaya puwede mong panatilihin ang mga ginagamit mo.

#### Ano ang itinatago nito

- Upgrade: ang mismong button at ang banner ng subscription sa Docs.
- Ask Gemini: ang mismong button, ang mga AI action para sa mga file sa Drive, ang menu na Gemini sa Docs at Sheets, at ang Analyze with Gemini sa Sheets.
- Suggest file moves: ang mungkahi sa itaas ng mga file mo sa Aking Drive at sa mga folder.
- Ask YouTube: ang button sa tabi ng search bar at ang Ask sa ibaba ng mga video sa desktop site.

#### Paano ito gumagana

- Gumagana agad ito pagka-install, kahit sa mga tab na bukas na.
- Ipinapakita ng arrow sa tabi ng switch kung ano ang itinatago at kung saan.
- I-off ang “Itago ang mga button” sa itaas para bumalik ang lahat ng button. I-on ulit ito para itago muli ang mga dating nakatago.
- May dalawang opsyonal na site. Lagyan ng check ang “Calendar” o i-on ang “Ask YouTube”, at hihilingin ng browser mo na payagan ang access.
- Available ang interface sa 40 wika.

#### Mga pahintulot

- Sine-save ng Storage sa device mo ang mga pinili mo at ang sariling status ng extension.
- Inilalapat ng Scripting ang extension sa mga tab na bukas na.
- Kailangan ang access sa mail.google.com, drive.google.com, at docs.google.com para mahanap ang mga button.
- Hinihingi lang ang access sa calendar.google.com at www.youtube.com kapag pinili mong itago ang mga button doon. Kapag inalis mo ang check sa Calendar, maaalis din ang access dito. Mananatili ang access sa YouTube hanggang sa alisin mo ito sa mga setting ng extension sa browser mo.

#### Privacy

Walang kailangang account, walang analytics, walang pangongolekta ng data, walang network request. Sa mismong device mo hinahanap ng extension ang mga button. Patakaran sa privacy: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Libre at open source: https://github.com/maximtop/hide-gmail-upgrade-button

Hindi kaakibat, ineendorso, o isini-sponsor ng Google ang extension na ito.

================================================================================

## Vietnamese (vi)

Ẩn các nút Upgrade và Ask Gemini trong Gmail, Google Drive, Tài liệu, Trang tính và Trang trình bày. Mỗi nút có công tắc riêng, nên bạn có thể giữ lại những nút mình dùng.

#### Những gì được ẩn

- Upgrade: chính nút này và biểu ngữ quảng cáo gói thuê bao trong Tài liệu.
- Ask Gemini: chính nút này, các thao tác AI cho tệp trong Drive, trình đơn Gemini trong Tài liệu và Trang tính, cùng mục Analyze with Gemini trong Trang tính.
- Suggest file moves: đề xuất phía trên danh sách tệp trong Drive của tôi và trong các thư mục.
- Ask YouTube: nút bên cạnh ô tìm kiếm và nút Ask bên dưới video, trên trang web dành cho máy tính.

#### Cách hoạt động

- Hoạt động ngay sau khi cài đặt, kể cả trong các thẻ đã mở sẵn.
- Mũi tên bên cạnh công tắc cho biết những gì được ẩn và ở đâu.
- Tắt “Ẩn các nút” ở trên cùng để hiện lại tất cả các nút. Bật lại để ẩn đúng những nút trước đó.
- Có hai trang web tùy chọn. Khi bạn đánh dấu vào ô “Lịch” hoặc bật “Ask YouTube”, trình duyệt sẽ yêu cầu bạn cấp quyền truy cập.
- Giao diện hỗ trợ 40 ngôn ngữ.

#### Quyền của tiện ích

- Quyền lưu trữ dùng để lưu các lựa chọn của bạn và trạng thái của tiện ích ngay trên thiết bị.
- Quyền chạy tập lệnh dùng để áp dụng tiện ích cho các thẻ đã mở sẵn.
- Cần có quyền truy cập mail.google.com, drive.google.com và docs.google.com để tìm các nút.
- Tiện ích chỉ yêu cầu quyền truy cập calendar.google.com và www.youtube.com khi bạn bật tính năng ẩn nút trên các trang đó. Khi bạn bỏ chọn Lịch, quyền truy cập Lịch cũng được thu hồi. Quyền truy cập YouTube vẫn còn cho đến khi bạn thu hồi trong phần cài đặt tiện ích của trình duyệt.

#### Quyền riêng tư

Không cần tài khoản, không dùng công cụ phân tích, không thu thập dữ liệu, không gửi yêu cầu mạng. Tiện ích tìm các nút ngay trên thiết bị của bạn. Chính sách quyền riêng tư: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Miễn phí và mã nguồn mở: https://github.com/maximtop/hide-gmail-upgrade-button

Tiện ích này không liên kết với Google, cũng không được Google chứng thực hay tài trợ.

================================================================================

## Japanese (ja)

Gmail、Google ドライブ、ドキュメント、スプレッドシート、スライドの Upgrade ボタンと Ask Gemini ボタンを非表示にする拡張機能です。ボタンごとにスイッチがあるので、使うボタンはそのまま残せます。

#### 非表示になるもの

- Upgrade：ボタン本体と、ドキュメントに表示されるサブスクリプションの案内バナー。
- Ask Gemini：ボタン本体、ドライブのファイルに対する AI アクション、ドキュメントとスプレッドシートの Gemini メニュー、スプレッドシートの Analyze with Gemini。
- Suggest file moves：マイドライブやフォルダで、ファイル一覧の上に表示される提案。
- Ask YouTube：パソコン版サイトで検索欄の横に表示されるボタンと、動画の下に表示される Ask。

#### 使い方

- インストール直後から、すでに開いているタブでも動作します。
- スイッチの横の矢印をクリックすると、何がどこで非表示になるかを確認できます。
- 一番上の「ボタンを非表示にする」をオフにすると、すべてのボタンが再び表示されます。もう一度オンにすると、前と同じボタンが非表示になります。
- オプションで、さらに 2 つのサイトでも使えます。「カレンダー」にチェックを入れるか「Ask YouTube」をオンにすると、ブラウザがアクセスの許可を求めます。
- インターフェースは 40 言語に対応しています。

#### 権限

- ストレージ：設定内容と拡張機能自体の状態を、お使いのデバイスに保存します。
- スクリプトの実行：すでに開いているタブに拡張機能を適用します。
- mail.google.com、drive.google.com、docs.google.com へのアクセス：ボタンを見つけるために必要です。
- calendar.google.com と www.youtube.com へのアクセス：これらのサイトでも使うように設定したときだけ、許可を求めます。「カレンダー」のチェックを外すと、その許可は取り消されます。YouTube へのアクセス許可は、ブラウザの拡張機能の設定で取り消すまで残ります。

#### プライバシー

アカウントは不要です。アナリティクスも、データ収集も、外部への通信もありません。ボタンの検出は、すべてお使いのデバイス上で行われます。プライバシー ポリシー：https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

無料・オープンソース：https://github.com/maximtop/hide-gmail-upgrade-button

この拡張機能は Google と提携しておらず、Google による承認や後援も受けていません。

================================================================================

## Korean (ko)

Gmail, Google Drive, Docs, Sheets, Slides에서 Upgrade 버튼과 Ask Gemini 버튼을 숨깁니다. 버튼마다 스위치가 따로 있어, 사용하는 버튼은 그대로 둘 수 있습니다.

#### 숨기는 항목

- Upgrade: 버튼 자체와 Docs의 구독 홍보 배너.
- Ask Gemini: 버튼 자체, Drive 파일에 대한 AI 작업, Docs와 Sheets의 Gemini 메뉴, Sheets의 Analyze with Gemini.
- Suggest file moves: 내 드라이브와 폴더에서 파일 목록 위에 표시되는 제안.
- Ask YouTube: 데스크톱 사이트의 검색창 옆 버튼과 동영상 아래 Ask.

#### 사용 방법

- 설치하면 이미 열려 있는 탭에서도 바로 작동합니다.
- 스위치 옆 화살표를 누르면 어디에서 무엇이 숨겨지는지 볼 수 있습니다.
- 맨 위의 ‘버튼 숨기기’를 끄면 모든 버튼이 다시 나타납니다. 다시 켜면 이전과 같은 버튼이 숨겨집니다.
- 사이트 두 곳은 선택 사항입니다. ‘Calendar’를 체크하거나 ‘Ask YouTube’를 켜면 브라우저에서 액세스를 허용할지 묻습니다.
- 인터페이스는 40개 언어로 제공됩니다.

#### 권한

- 저장소: 선택한 설정과 확장 프로그램 자체의 상태를 사용자의 기기에 보관합니다.
- 스크립트 실행: 이미 열려 있는 탭에 확장 프로그램을 적용합니다.
- mail.google.com, drive.google.com, docs.google.com 액세스: 버튼을 찾는 데 필요합니다.
- calendar.google.com, www.youtube.com 액세스: 이 두 사이트에서 숨기기를 켤 때만 요청합니다. ‘Calendar’ 체크를 해제하면 해당 액세스 권한도 함께 삭제됩니다. YouTube 액세스 권한은 브라우저의 확장 프로그램 설정에서 삭제할 때까지 유지됩니다.

#### 개인정보 보호

계정은 필요 없습니다. 분석 도구도, 데이터 수집도, 네트워크 요청도 없습니다. 버튼을 찾는 작업은 모두 사용자의 기기에서 이루어집니다. 개인정보처리방침: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

무료 오픈 소스: https://github.com/maximtop/hide-gmail-upgrade-button

이 확장 프로그램은 Google과 제휴 관계가 없으며 Google의 보증이나 후원을 받지 않습니다.

================================================================================

## Chinese, Simplified (zh_CN)

隐藏 Gmail、Google 云端硬盘、文档、表格和幻灯片中的 Upgrade 和 Ask Gemini 按钮。每个按钮都有独立开关，常用的可以保留。

#### 隐藏哪些内容

- Upgrade：按钮本身，以及文档中推广订阅的横幅。
- Ask Gemini：按钮本身、云端硬盘中针对文件的 AI 操作、文档和表格中的 Gemini 菜单，以及表格中的 Analyze with Gemini。
- Suggest file moves：“我的云端硬盘”和文件夹中显示在文件上方的建议。
- Ask YouTube：桌面版网站上搜索框旁的按钮，以及视频下方的 Ask。

#### 使用方法

- 安装后立即生效，已打开的标签页也不例外。
- 点击开关旁的箭头，即可查看会隐藏什么、在哪里隐藏。
- 关闭顶部的“隐藏按钮”，所有按钮都会恢复显示。再次开启，则会隐藏同样的按钮。
- 另有两个可选网站。勾选“日历”或开启“Ask YouTube”后，浏览器会询问是否允许访问。
- 界面支持 40 种语言。

#### 权限

- 存储：将您的选择和扩展程序自身的状态保存在您的设备上。
- 运行脚本：将扩展程序应用到已打开的标签页。
- 访问 mail.google.com、drive.google.com 和 docs.google.com 网站：需要此权限才能找到按钮。
- 访问 calendar.google.com 和 www.youtube.com 网站：仅在您选择隐藏这些网站上的按钮时才会请求。取消勾选“日历”后，相应的访问权限会随之撤销。YouTube 的访问权限会一直保留，直到您在浏览器的扩展程序设置中将其移除。

#### 隐私

无需账号，不做数据分析，不收集数据，不发送网络请求。查找按钮的过程全部在您的设备上完成。隐私权政策：https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

免费开源：https://github.com/maximtop/hide-gmail-upgrade-button

本扩展程序与 Google 没有关联，也未获得 Google 的认可或赞助。

================================================================================

## Chinese, Traditional (zh_TW)

隱藏 Gmail、Google 雲端硬碟、文件、試算表和簡報中的 Upgrade 和 Ask Gemini 按鈕。每個按鈕都有獨立開關，常用的可以保留。

#### 隱藏哪些內容

- Upgrade：按鈕本身，以及文件中推廣訂閱方案的橫幅。
- Ask Gemini：按鈕本身、雲端硬碟中針對檔案的 AI 動作、文件和試算表中的 Gemini 選單，以及試算表中的 Analyze with Gemini。
- Suggest file moves：「我的雲端硬碟」和資料夾中顯示在檔案上方的建議。
- Ask YouTube：電腦版網站上搜尋欄旁的按鈕，以及影片下方的 Ask。

#### 使用方式

- 安裝後立即生效，已開啟的分頁也不例外。
- 按一下開關旁的箭頭，即可查看會隱藏什麼、在哪裡隱藏。
- 關閉頂端的「隱藏按鈕」，所有按鈕都會恢復顯示。再次開啟，則會隱藏同樣的按鈕。
- 另有兩個選用網站。勾選「日曆」或開啟「Ask YouTube」後，瀏覽器會詢問是否允許存取。
- 介面支援 40 種語言。

#### 權限

- 儲存空間：將您的選擇和擴充功能本身的狀態儲存在您的裝置上。
- 執行指令碼：將擴充功能套用到已開啟的分頁。
- 存取 mail.google.com、drive.google.com 和 docs.google.com 網站：需要這項權限才能找到按鈕。
- 存取 calendar.google.com 和 www.youtube.com 網站：只有在您選擇隱藏這些網站上的按鈕時，才會提出要求。取消勾選「日曆」後，相應的存取權會隨之撤銷。YouTube 的存取權會一直保留，直到您在瀏覽器的擴充功能設定中將其移除為止。

#### 隱私權

不需要帳戶，不進行數據分析，不收集資料，也不發出網路要求。尋找按鈕的過程全都在您的裝置上完成。隱私權政策：https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

免費且開放原始碼：https://github.com/maximtop/hide-gmail-upgrade-button

本擴充功能與 Google 沒有關聯，也未獲得 Google 的認可或贊助。

================================================================================

## Catalan (ca)

Amaga els botons Upgrade i Ask Gemini a Gmail, Google Drive, Documents, Fulls de càlcul i Presentacions. Cada botó té el seu propi interruptor, i així pots conservar els que fas servir.

#### Què amaga

- Upgrade: el botó mateix i el bàner de subscripció de Documents.
- Ask Gemini: el botó mateix, les accions d’IA per als fitxers de Drive, el menú Gemini de Documents i Fulls de càlcul, i Analyze with Gemini a Fulls de càlcul.
- Suggest file moves: el suggeriment que apareix damunt dels fitxers a «La meva unitat» i a les carpetes.
- Ask YouTube: el botó del costat del cercador i el botó Ask que apareix a sota dels vídeos, a la versió per a ordinadors.

#### Com funciona

- L’extensió funciona tan bon punt s’instal·la, fins i tot a les pestanyes ja obertes.
- La fletxa del costat de cada interruptor mostra què s’amaga i on.
- Desactiva «Amaga els botons», a la part superior, per recuperar tots els botons. Torna a activar-lo per amagar els mateixos d’abans.
- Hi ha dos llocs opcionals. Marca «Calendar» o activa «Ask YouTube», i el navegador et demanarà que permetis l’accés.
- La interfície està disponible en 40 idiomes.

#### Permisos

- L’emmagatzematge desa al dispositiu les teves preferències i l’estat de l’extensió mateixa.
- El permís d’execució de scripts serveix per aplicar l’extensió a les pestanyes ja obertes.
- L’accés a mail.google.com, drive.google.com i docs.google.com és necessari per trobar els botons.
- L’accés a calendar.google.com i www.youtube.com només es demana si decideixes amagar-hi botons. Si desmarques Calendar, se’n retira l’accés. El de YouTube es manté fins que el retiris a la configuració d’extensions del navegador.

#### Privadesa

Sense compte, sense estadístiques d’ús, sense recollida de dades i sense sol·licituds de xarxa. L’extensió busca els botons directament al dispositiu. Política de privadesa: https://github.com/maximtop/hide-gmail-upgrade-button/blob/master/PRIVACY.md

Gratuïta i de codi obert: https://github.com/maximtop/hide-gmail-upgrade-button

Aquesta extensió no està afiliada a Google ni en té el suport ni el patrocini.
