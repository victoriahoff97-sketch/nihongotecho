/* Nihongo Techō – „Was ist neu“: kurze Notizen zu jedem Update (Anzeige: js/news.js)
   Bei jedem Update, das veröffentlicht wird, OBEN einen Eintrag ergänzen – neueste zuerst.
   id: eindeutig und nie wieder ändern (Datum, zweites Update am selben Tag z. B. „2026-10-24-2“).
   items: höchstens 5, je { t: kurzer Titel, d: ein Satz – was es ist und wo man es findet }.
   Geschrieben für Leute, die die Idee nicht hatten: Alltagssprache, kein App-Jargon. */
'use strict';
(function (App) {
  App.NEWS = [
    {
      id: '2026-12-30-grammatik-zahl', date: '30. Dezember',
      items: [
        { t: 'Grammatik-Zahl stimmt wieder', d: 'Jeder Grammatikpunkt bringt zwei Aufgaben mit. Die Zahl bei „Jetzt wiederholen“ zählt jetzt diese Aufgaben, also genau das, was in der Runde kommt.' },
      ],
    },
    {
      id: '2026-12-30-ordner', date: '30. Dezember',
      items: [
        { t: 'Lektionen zuklappen', d: 'Unter Vokabeln lässt sich jede Lektion wie ein Ordner zuklappen: Überschrift antippen oder rechts oben „Alle zuklappen“. Die App merkt sich, was zu ist.' },
        { t: 'Adventskalender zum Nachlesen', d: 'Alle Sätze und Wörter aus den Türchen stehen jetzt unter Ausdrücke im Reiter „Adventskalender“. Von dort übernimmst du sie in deine Sammlung.' },
        { t: 'Eingefügter Text ist lesbar', d: 'Text aus dem Netz übernimmt beim Einfügen in „Getippt“ keine fremden Farben mehr. Im Dunkelmodus ist er jetzt hell, auch in älteren Einträgen.' },
        { t: 'Merkbild zur Möhre', d: 'Warum steckt in 人参 ein Mensch? Das zeigt eine kleine Zeichnung beim Wort にんじん, zu finden unter Vokabeln.' },
      ],
    },
    {
      id: '2026-12-29-eigenes-sudoku', date: '29. Dezember',
      items: [
        { t: 'Eigenes Kanji-Sudoku', d: 'Such dir neun Kanji selbst aus oder lass sie aus deiner Lernschlange würfeln, ähnliche oder gemischt. Unter Üben › Kanji-Sudoku, deine Sets bleiben gespeichert.' },
      ],
    },
    {
      id: '2026-12-29-genki1-workbook', date: '29. Dezember',
      items: [
        { t: 'Genki I Workbook', d: 'Alle Arbeitsblätter der Lektionen 1–12 zum Ausfüllen mit dem Stift, „Lösung“ klappt das Lösungsheft daneben auf. Unter Üben › Workbooks, mit dem Genki-Code.' },
      ],
    },
    {
      id: '2026-12-28-forum-satz', date: '28. Dezember',
      items: [
        { t: 'Forum-Satz zählt auf allen Geräten', d: 'Satz des Tages am Handy geschrieben? Dann ist „Japanisch angewendet“ auch am Tablet abgehakt. Verbinden: Forum › „⋯“ › „Meine anderen Geräte“.' },
      ],
    },
    {
      id: '2026-12-27-nomen-verb', date: '27. Dezember',
      items: [
        { t: 'Welches Verb gehört dazu?', d: 'Auch bei rund 260 Nomen steht jetzt „So verwendet man es“: 傘をさす, 風邪をひく, 薬を飲む (Medizin „trinkt“ man). Du siehst es im Eintrag und auf der Karteikarte.' },
      ],
    },
    {
      id: '2026-12-27-satzsuche', date: '27. Dezember',
      items: [
        { t: 'Beispielsätze passen besser', d: 'Satzvorschläge beim Eintragen enthalten jetzt wirklich dein Wort. Bei 舞う (wirbeln) kommt also kein お見舞い (Krankenbesuch) mehr.' },
      ],
    },
    {
      id: '2026-12-27-wortmuster', date: '27. Dezember',
      items: [
        { t: 'So verwendet man es', d: 'Bei gut 300 Wörtern steht jetzt dabei, womit man sie benutzt: 犬が好き, 駅に近い, 全然分からない. Du siehst es im Eintrag und auf der Rückseite der Karteikarte.' },
        { t: 'Muster selbst eintragen', d: 'Fehlt es bei einem Wort? Vokabel bearbeiten, oben „Ausführlich“ wählen und bei „So verwendet man es“ eine Zeile schreiben, zum Beispiel: 一面の雪 = alles voller Schnee.' },
      ],
    },
    {
      id: '2026-12-27-tal', date: '27. Dezember',
      items: [
        { t: 'Ein Tal für jede Jahreszeit', d: 'Der Kasten mit „Jetzt wiederholen“ zeigt jetzt ein gemaltes japanisches Tal. Jeden Monat sieht es anders aus: Schnee, Kirschblüte, Sommergrün, Herbstlaub.' },
      ],
    },
    {
      id: '2026-12-27-tagespensum', date: '27. Dezember',
      items: [
        { t: 'Tagespensum: weniger auf einmal', d: 'Zu viele Wiederholungen? Unter Einstellungen › Lernen einschalten: Dann kommen täglich nur die 25 dringendsten Wörter dran, dazu Zeichen und Grammatik.' },
        { t: 'Für heute geschafft', d: 'Mit Tagespensum bist du nach deiner Portion fertig, der Rest wartet auf die nächsten Tage. Wie viele Wörter es sind, stellst du selbst ein.' },
        { t: 'Neues mit Maß', d: 'Neue Karten gibt es nur, solange nicht mehr als 80 Wiederholungen am Tag zusammenkommen. Die Zahl änderst du unter Einstellungen › Lernen, 0 schaltet sie ab.' },
      ],
    },
    {
      id: '2026-12-26-quiz-auswertung', date: '26. Dezember',
      items: [
        { t: 'Kanji-Quiz startet mit einem Tipp', d: 'Oben stellst du ein, was drankommt: „Frei üben“ oder „Lernschlange“, dazu Quelle und Lektion. Ein Tipp auf eine Quizart darunter startet sofort.' },
        { t: 'Wort → Lesung: nur deine Wörter', d: 'Dieses Quiz fragt jetzt genau die Wörter, die du lernst oder schon kannst. Neu gelernte kommen von selbst dazu, unbekannte Beispielwörter nicht mehr dran.' },
        { t: 'Kanji-Quiz: zurück zur vorigen Frage', d: 'Zu schnell weitergetippt? „Vorige Frage“ zeigt die letzte Antwort noch einmal mit Auflösung. Verklickt? „Rückgängig“ lässt dich neu wählen.' },
        { t: 'Kanji-Quiz: was hast du verwechselt?', d: 'Am Ende der Runde steht jedes falsch beantwortete Kanji neben dem, mit dem du es verwechselt hast, beide mit Bedeutung.' },
        { t: 'Kanji-Quiz: Eintrag gleich öffnen', d: 'Nach der Auflösung öffnest du das gefragte und das falsch gewählte Kanji mit einem Tipp. Oben bringt dich „Weiter im Quiz“ an dieselbe Stelle zurück.' },
      ],
    },
    {
      id: '2026-12-26-hiku-saa', date: '26. Dezember',
      items: [
        { t: '引く und さあ vollständig', d: '引く heißt auch „ziehen“ und „(im Wörterbuch) nachschlagen“, さあ auch „na los“. Beides steht jetzt mit Beispielsatz dabei, dein Lernstand bleibt.' },
      ],
    },
    {
      id: '2026-12-26-zurueck-runde', date: '26. Dezember',
      items: [
        { t: 'Zurück aus der Übung', d: 'Aus einer laufenden Runde führt „←“ jetzt erst zur Auswahl der Übung (z. B. Kanji-Quiz) und nicht mehr gleich zur Üben-Seite. So startest du schnell mit etwas anderem.' },
        { t: 'Kanji-Quiz mit Vorschau', d: 'Üben › Kanji-Quiz zeigt die drei Quizarten jetzt als Karten mit einem kleinen Beispiel. Karte antippen, oben auf „Frei üben“ – los geht’s.' },
      ],
    },
    {
      id: '2026-12-26-lernregeln', date: '26. Dezember',
      items: [
        { t: 'Beide Richtungen kommen von selbst', d: 'Jedes Wort in der Lernschlange kommt jetzt auch Deutsch → Japanisch dran, sobald es beim Lesen eine Woche Abstand hat. Das gilt auch für importierte Listen.' },
        { t: 'Kein Fortschritt geht mehr verloren', d: 'Ein zweiter Tipp auf „Lernschlange“ setzt ein Wort nicht mehr zurück. Nach einer Prüfung beginnt nur das Lesen von vorn, Deutsch → Japanisch behält seinen Stand.' },
        { t: 'Neue Kanji ohne Einstufen', d: 'Karteikarten › Kanji › „Neue lernen“ bringt jetzt auch ungeprüfte Kanji, Lektion für Lektion. Kennst du eins schon, tippst du auf „Kann ich schon“.' },
        { t: 'Grammatik ist sofort dran', d: 'Setzt du einen Grammatikpunkt auf „Lernschlange“, kommt er noch heute. Die Grenze von zwei pro Tag und der Knopf für ganze Lektionen sind weg.' },
        { t: 'Weniger Einstellungen, klarere Knöpfe', d: 'Bei den Karteikarten siehst du, was für den Lernstand zählt und was nur Üben ist. Einstufen ist immer an, Kanji zum Schreiben kommen aus allen Quellen.' },
      ],
    },
    {
      id: '2026-12-26-gleich-geschrieben', date: '26. Dezember',
      items: [
        { t: 'Gleich geschrieben, anderes Wort', d: 'そば „neben“ und そば „Nudeln“ bleiben zwei Vokabeln, auch wenn du eine Sicherung auf einem neuen Gerät einspielst. Dein Lernstand bleibt bei beiden.' },
        { t: 'Fehlende Wörter in N4 und N3', d: '～月 „… Monate“ und 一時 „eine Zeit lang“ sind jetzt dabei. Sie kommen beim nächsten Start von selbst dazu.' },
      ],
    },
    {
      id: '2026-12-26-themenseiten', date: '26. Dezember',
      items: [
        { t: 'Genki: Themenseiten zum Abfragen', d: 'Bahnhof, Supermarkt, Arzt, Bank, Hotel, Friseur: 90 Wörter der „Useful Expressions“-Seiten sind jetzt Vokabeln ihrer Lektion, zu lernen über Einstufen oder „Neue lernen“.' },
        { t: 'Ausdrücke: ganze Sätze für unterwegs', d: 'Neue Gruppen wie „Am Bahnhof“, „Beim Arzt“ und „Im Hotel“ unter Ausdrücke, dazu Glückwünsche und Neujahrsgrüße für Briefe und Karten.' },
      ],
    },
    {
      id: '2026-12-26-saetze-lesung', date: '26. Dezember',
      items: [
        { t: 'Sätze erkennen: Lesung eintragen', d: 'Tippst du dort ins Feld „Lesung“, geht kein leeres Fenster „schreiben üben“ mehr auf. Du kannst gleich losschreiben.' },
      ],
    },
    {
      id: '2026-12-26-avatare', date: '26. Dezember',
      items: [
        { t: '16 neue Avatare im Forum', d: 'Glöckchen, Glücksbringer, Fächer, Schmetterling, Eule und mehr: im Gruppenforum über „⋯“ › „Mein Avatar“ aussuchen, dazu eine Farbe.' },
      ],
    },
    {
      id: '2026-12-26-formular-stift', date: '26. Dezember',
      items: [
        { t: 'Eintragen mit Stift und Stimme', d: 'Bei Vokabeln, Ausdrücken, Kanji und Grammatik sitzen rechts im Feld jetzt Mikrofon und Stift. Neues kommt hinter das, was schon dasteht.' },
        { t: 'Auch im Unterricht', d: 'Unter „Getippt“ kannst du auf Deutsch oder Japanisch diktieren, und „Eigenes Fazit“ in der Zusammenfassung geht mit Stimme und Stift.' },
      ],
    },
    {
      id: '2026-12-26-suche-mikro', date: '26. Dezember',
      items: [
        { t: 'Suchen durch Sprechen', d: 'In jedem Suchfeld sitzt neben dem Stift jetzt ein Mikrofon. Deutsch oder 日本語 wählen, das Wort sagen – die Treffer kommen sofort.' },
        { t: 'Unterricht: Blättern ohne Springen', d: '„Vorherige“ und „Nächste“ bleiben immer am selben Platz, und der offene Bereich, z. B. „Material“, bleibt beim Blättern offen.' },
        { t: 'Unterricht merkt sich dein Papier', d: 'Eine neue Mitschrift bietet zuerst das Papier vom letzten Mal an. Die anderen stehen weiter darunter.' },
        { t: 'Bibliothek: Bereich oben einklappen', d: 'Brauchst du „Notizbücher“ und „Ordner“ nicht, tippe auf „Einklappen“. Er bleibt zu, bis du ihn wieder öffnest.' },
      ],
    },
    {
      id: '2026-12-26-schreibblatt', date: '26. Dezember',
      items: [
        { t: 'Schreibblätter sehen überall gleich aus', d: 'Ob Unterricht, Tagebuch, Smalltalk, Buchaufgabe oder Workbook: Beim Schreiben steht jeder Knopf oben rechts immer an derselben Stelle.' },
        { t: 'Buchaufgabe ausblenden', d: 'Der Knopf „Aufgabe“ (früher „Nebeneinander“) zeigt die Aufgabe neben dem Blatt oder blendet sie aus. Mit „Buch“ schreibst du auf einer Doppelseite.' },
        { t: 'Neue Vokabel aus jedem Blatt', d: 'Über „⋯“ legst du jetzt auch im Workbook, auf freien Blättern und in PDFs Vokabeln, Grammatik und Ausdrücke an. „Vokabeln auslesen“ steht ebenfalls dort.' },
      ],
    },
    {
      id: '2026-12-26-genki2-kanji', date: '26. Dezember',
      items: [
        { t: 'Genki-Wörter stehen nur noch einmal da', d: 'Hattest du ein Wort wie 予定 oder 呼ぶ schon selbst oder aus JLPT N5, gehört es jetzt zu seiner Genki-Lektion. Lernstand, eigene Sätze und Notizen ziehen mit um.' },
        { t: 'Genki-II-Kanji vollständig', d: 'Kanji wie 不 oder 世, die schon aus WaniKani da waren, haben jetzt Lektion, Beispielwörter und Merkhilfe aus Genki II. Dein Lernstand bleibt.' },
        { t: 'Einstufen: WaniKani zählt mit', d: 'Genki- und JLPT-Kanji, die bei WaniKani ab „Master“ stehen, fragt „Einstufen“ nicht mehr ab. Dafür muss ihr WaniKani-Level auf der Seite „Pakete“ an sein.' },
      ],
    },
    {
      id: '2026-12-26-kanji-wahl', date: '26. Dezember',
      items: [
        { t: 'Kanji-Quiz: Welches Kanji ist es?', d: 'Kanji › Kanji-Quiz › „Bedeutung → Kanji“: „kaufen“ lesen, aus vier ähnlichen das richtige wählen – auch unbekannte sind dabei. Danach siehst du alle Bedeutungen.' },
      ],
    },
    {
      id: '2026-12-26-kanji-schritte', date: '26. Dezember',
      items: [
        { t: 'Kanji: erst lesen, dann schreiben', d: 'Auf der Kanji-Seite steht das Auge für Lesen, der Stift für Schreiben. Was du lesen kannst, ist unter „Kanji schreiben“ frei – los geht es mit „Neue schreiben“.' },
        { t: 'Nach dem Einstufen gleich schreiben', d: 'Am Ende einer Kanji-Runde beim Einstufen steht, wie viele Kanji du jetzt schreiben kannst – mit Knopf dorthin.' },
        { t: 'Kanji schreiben ist eine eigene Seite', d: 'Üben › Kanji und Schreiben: „Kanji schreiben“ ist mit dem Stift und zählt für den Lernstand. Das Kanji-Quiz fragt nur noch Bedeutung und Lesung ab.' },
        { t: 'Warum heute nichts Neues kommt', d: 'Ist das Tageslimit für neue Karten erreicht, steht das jetzt auch auf der Startseite beim Kanji-Lernstand unter „Schreiben“.' },
      ],
    },
    {
      id: '2026-12-26-daneben', date: '26. Dezember',
      items: [
        { t: 'Unterricht: Folien neben der Mitschrift', d: 'Im Schreibblatt einer Stunde zeigt „Material“ oben die Folien, eine Mitschrift oder die Hausaufgabe links oder rechts daneben. Du schreibst dabei weiter.' },
        { t: 'Auch neben getippten Notizen', d: 'In der Stunde unter „Getippt“ öffnet „Material daneben“ dieselbe Spalte. Welche Folie zuletzt zu sehen war, merkt sich die App.' },
      ],
    },
    {
      id: '2026-12-26-aufraeumen', date: '26. Dezember',
      items: [
        { t: 'Einstufen: nur aufräumen', d: 'Beim Einstufen oben „Nur aufräumen“ wählen: Du sagst „Kann ich“ oder „Noch offen“. Was offen ist, bleibt ungeprüft – in die Lernschlange kommt nichts.' },
        { t: 'Leere Seiten verschwinden', d: 'Schließt du ein Schreibblatt, fallen Seiten ohne Inhalt von selbst weg, einmalig auch in alten Blättern. Kurz danach geht es mit „Rückgängig“ zurück.' },
        { t: 'Hören: Durchsagen machen Pause', d: 'Der Reiter „Durchsagen“ war noch zu schwer und ist vorerst weg. Er kommt zurück, wenn wir so weit sind.' },
      ],
    },
    {
      id: '2026-12-26-korrekturen', date: '26. Dezember',
      items: [
        { t: 'Mehr Deutsch bei WaniKani', d: 'Kanji aus WaniKani haben jetzt eine deutsche Bedeutung, und leere Deutsch-Felder (z. B. 磨く, 頼む) sind gefüllt. Was du selbst geschrieben hast, bleibt.' },
        { t: 'Suche und Konjugieren', d: 'Bei „Hund“ steht nicht mehr „auch als ふんd“. Und 要る (brauchen) wird nicht mehr nach einer Potentialform gefragt, die es nicht gibt.' },
        { t: 'Gullideckel fürs Tagebuch', d: 'Für die Tagebuch-Deckel zählen jetzt nur noch japanische Sätze, keine deutschen Zeilen oder Notizen. Ein zu früh vergebener Deckel kommt mit genug Sätzen zurück.' },
      ],
    },
    {
      id: '2026-12-26-doppelte', date: '26. Dezember',
      items: [
        { t: 'WaniKani: keine doppelten Wörter mehr', d: 'Wörter wie 文化, die es aus WaniKani und aus Genki II gab, stehen jetzt nur noch einmal da. Dein Lernstand geht dabei mit, „Kann ich“ bleibt „Kann ich“.' },
        { t: 'Ausdrücke: Lernstand bleibt erhalten', d: 'Bei rund 80 Ausdrücken wie 今日 oder 赤い ging der Lernstand Deutsch → Japanisch bei jedem Start verloren. Das ist behoben; stufe sie bitte einmal neu ein.' },
        { t: 'Einstufen: keine überflüssigen Fragen', d: 'Lernst du ein Wort auf Japanisch noch, fragt dich „Einstufen“ nicht mehr auch von Deutsch nach Japanisch danach. Es kommt dran, sobald es beim Lesen auf „Kann ich“ steht.' },
      ],
    },
    {
      id: '2026-12-26-hoeren', date: '26. Dezember',
      items: [
        { t: 'Hör-Kette: lange Videos am Stück', d: 'Lange Videos sind nicht mehr in Teile zerlegt. Du hörst einfach weiter und tippst erst am Ende „Gehört“. Deine Minuten zählen wie bisher, und deine Stelle bleibt.' },
      ],
    },
    {
      id: '2026-12-26-suche', date: '26. Dezember',
      items: [
        { t: 'Suche mit Stift: richtiger Treffer', d: 'Tippst du bei offenem Schreibfeld auf ein Suchergebnis, öffnet sich jetzt genau dieser Eintrag. Vorher konnte die Liste verrutschen und ein anderer aufgehen.' },
      ],
    },
    {
      id: '2026-12-26-mikrofon', date: '26. Dezember',
      items: [
        { t: 'Karten: Mikrofon neben dem Antwortfeld', d: 'Diktierst du dort eine Antwort und die Erkennung schreibt ein anderes Kanji, das gleich klingt, zählt sie bei Vokabeln und Ausdrücken jetzt als richtig.' },
      ],
    },
    {
      id: '2026-12-26-gehoert', date: '26. Dezember',
      items: [
        { t: 'Diktieren: を wird besser verstanden', d: 'Schreibt die Spracherkennung statt を ein gleich klingendes Zeichen (部屋大掃除 statt 部屋を掃除), zählt deine diktierte Antwort jetzt als richtig – auch bei Grammatik.' },
      ],
    },
    {
      id: '2026-12-26-schreiben', date: '26. Dezember',
      items: [
        { t: 'Kanji schreiben: wann kommt es wieder?', d: 'Auch bei „Lernschlange üben“ und „Frei üben“ steht hinter „Richtig“ jetzt, wann das Kanji wieder dran ist. Der Termin selbst ändert sich dort nicht.' },
        { t: 'Grammatik: klarerer Name', d: 'Der Eintrag zu den Adjektiven aus Genki I, Lektion 5 heißt jetzt „Konjugation der Adjektive – Vergangenheit, Verneinung und beides“. Dein Lernstand bleibt.' },
      ],
    },
    {
      id: '2026-12-26-material', date: '26. Dezember',
      items: [
        { t: 'Unterricht: Material auf einen Blick', d: 'In der Liste unter Unterricht steht rechts bei jeder Stunde „Material ✓“ oder „Material fehlt“. So siehst du sofort, ob die Folien der Stunde schon hochgeladen sind.' },
      ],
    },
    {
      id: '2026-12-25-karten-alles', date: '25. Dezember',
      items: [
        { t: 'Karteikarten: alles gemischt', d: 'Unter Üben › Karteikarten gibt es jetzt „Alles“: Vokabeln, Kanji, Grammatik und Ausdrücke in einer Runde – auch nur für eine Lektion oder ein Niveau.' },
      ],
    },
    {
      id: '2026-12-25-ueben', date: '25. Dezember',
      items: [
        { t: 'Üben: aufgeräumt', d: 'Oben bleiben die vier Hauptsachen: Wiederholen, Karteikarten, Einstufen und Grammatik üben. Konjugieren und Lückensätze öffnest du über die Kachel „Grammatik üben“.' },
        { t: 'Weitere Übungen zum Aufklappen', d: 'Kanji und Schreiben, Workbooks und Testen (Prüfungen, Kimon) sind jetzt drei Zeilen unten auf der Seite Üben. Antippen klappt sie auf, offene bleiben offen.' },
      ],
    },
    {
      id: '2026-12-25-deutsch-suche', date: '25. Dezember',
      items: [
        { t: 'Vokabel über das deutsche Wort finden', d: 'Beim Anlegen einer Vokabel genügt jetzt das Deutsche: „Regenschirm“ eintragen, „Automatisch ausfüllen“ tippen, und die App sucht das japanische Wort dazu.' },
      ],
    },
    {
      id: '2026-12-25-verknuepfen-info', date: '25. Dezember',
      items: [
        { t: 'Was macht „Verknüpfen“?', d: 'Fahr bei Vokabeln, Grammatik oder Ausdrücken mit Maus oder Stift über den Knopf oben rechts: Ein kleines Fenster erklärt, wofür er da ist.' },
      ],
    },
    {
      id: '2026-12-25-feiner-unterschied', date: '25. Dezember',
      items: [
        { t: 'Der feine Unterschied', d: 'Bei 44 Gruppen ähnlicher Wörter, zum Beispiel 横 und 隣 für „neben“, erklärt ein Kasten an der Vokabel, wann du sie austauschen kannst.' },
        { t: 'Neue Übung „Was passt?“', d: 'Passt nur das eine Wort, nur das andere oder beide? Zu finden im Kasten und unter Vokabeln › Gleiche Bedeutung, nur mit Wörtern aus deiner Lernschlange.' },
      ],
    },
    {
      id: '2026-12-25-sprechen', date: '25. Dezember',
      items: [
        { t: 'Gesprochene Antworten fairer geprüft', d: 'Schreibt die Spracherkennung 1つ statt 一つ oder ein anderes Kanji mit gleicher Aussprache, zählt deine Antwort jetzt als richtig – auf den Karten und beim Nachsprechen.' },
        { t: 'Weitersprechen', d: 'War die Aufnahme zu früh vorbei? Tippe auf „Weitersprechen“: Der Rest kommt hinter das schon Gehörte. Den Knopf gibt es auf den Karten und bei „Vorlesen prüfen“.' },
      ],
    },
    {
      id: '2026-12-25-synonyme', date: '25. Dezember',
      items: [
        { t: 'Synonyme direkt am Wort', d: 'Öffnest du eine Vokabel, stehen rechts im neuen Kasten „Synonyme“ alle Wörter mit derselben Bedeutung, zum Beispiel 全部 bei すべて.' },
        { t: 'Gleiche Bedeutung findet mehr', d: 'Unter Vokabeln › Gleiche Bedeutung fehlten Wörter wie すべて (alles) oder 一番 (am meisten). Sie stehen jetzt bei den passenden Wörtern.' },
      ],
    },
    {
      id: '2026-12-25-kanji-sudoku', date: '25. Dezember',
      items: [
        { t: 'Kanji-Sudoku', d: 'Neun ähnlich aussehende Kanji lernen und damit ein Sudoku lösen: 118 Sets von N5 bis N3, abgeglichen mit Genki I und II. Unter Üben › Kanji-Sudoku.' },
        { t: 'Schreiben oder zusammensetzen', d: 'Jedes fehlende Kanji schreibst du mit Stift oder Finger, die App erkennt es und zeigt die Vorlage daneben. Oder du baust es aus seinen Radikalen zusammen.' },
      ],
    },
    {
      id: '2026-12-25-grosse-pruefung', date: '25. Dezember',
      items: [
        { t: 'Vokabelseiten öffnen sofort', d: 'Mit allen JLPT-Paketen brauchte jede Vokabelseite mehrere Sekunden. Jetzt ist sie gleich da.' },
        { t: 'Vorlesen: は richtig als „wa“', d: 'Sätze wie 彼は学生です wurden manchmal mit „ha“ vorgelesen. Das ist behoben, 92 Aufnahmen sind neu gesprochen.' },
        { t: 'Ausdrücke und Wörter verknüpft', d: 'Bei einem Ausdruck steht rechts „Wörter darin“, bei einer Vokabel „Ausdrücke mit diesem Wort“.' },
        { t: 'Ähnliche Wörter zuerst', d: 'Unter „Wörter mit gleichem Kanji“ stehen jetzt die vorn, die man leicht verwechselt, zum Beispiel 下がる und 下げる.' },
        { t: 'Grammatikaufgaben eindeutiger', d: 'Bei 26 Aufgaben war auch eine der „falschen“ Antworten möglich oder der Satz unglücklich. Sie sind ausgetauscht.' },
      ],
    },
    {
      id: '2026-12-23-buchaufgaben-code', date: '23. Dezember',
      items: [
        { t: 'Buchaufgaben kommen von selbst', d: 'In der Web-App laden sich die Genki-Buchaufgaben jetzt mit dem Genki-Code, ganz ohne Datei. Du findest sie bei der Grammatik unter Üben und in der Bibliothek.' },
      ],
    },
    {
      id: '2026-12-23-kanji-workbook-balken', date: '23. Dezember',
      items: [
        { t: 'Kanji-Workbook übersichtlicher', d: 'Jedes Kapitel ist jetzt ein Balken: links die Kanji der Lektion, rechts die Übungen mit deinem Stand. Die Seite springt zum Kapitel, an dem du zuletzt warst.' },
        { t: 'Genki II Workbook', d: 'Alle Arbeitsblätter von Lektion 13 bis 23 zum Ausfüllen mit dem Stift, das Lösungsheft klappst du im Blatt daneben auf. Unter Üben, kommt mit dem Genki-Code.' },
        { t: 'Lösungen zu den Buchaufgaben', d: 'Bei Genki-Buchaufgaben mit fester Antwort gibt es jetzt den Knopf „Lösung“ – auf der Aufgabe und im Blatt neben deinem Versuch. Freie Sprechübungen haben keine.' },
        { t: 'Eine Datei für alles von Genki', d: 'Die Datei „Genki-Komplett“ enthält Buchaufgaben, Lösungen und beide Workbooks. Einmal unter Pakete öffnen, dann ist alles auf dem Gerät.' },
      ],
    },
    {
      id: '2026-12-22-kanji-workbook-2', date: '22. Dezember',
      items: [
        { t: 'Kanji-Workbook komplett', d: 'Alle 32 Kapitel und Zusatzübungen unter Üben › Kanji-Workbook. Ist Genki freigeschaltet, lädt es sich von selbst. Oben wählst du das Kapitel.' },
      ],
    },
    {
      id: '2026-12-22-kanji-workbook', date: '22. Dezember',
      items: [
        { t: 'Kanji-Workbook mit dem Stift', d: 'Mit der Workbook-Paket-Datei gibt es unter Üben die Kachel „Kanji-Workbook“: auf die Buchseiten schreiben, „Lösung“ klappt das Lösungsheft daneben auf.' },
      ],
    },
    {
      id: '2026-12-21-uebung-merken', date: '21. Dezember',
      items: [
        { t: 'Übungen merken sich, wo du warst', d: 'Schaust du mitten in einer Übung woanders etwas nach, geht es mit der Zurück-Taste oder der Leiste „Weiter üben“ oben genau bei derselben Aufgabe weiter.' },
        { t: 'Mehrere Lektionen zusammen üben', d: 'Unter Üben › Grammatik üben kannst du jetzt mehrere Lektionen ankreuzen, zum Beispiel L2 und L10, und dann auf „Üben“ tippen.' },
      ],
    },
    {
      id: '2026-12-21-jlpt-grammatik', date: '21. Dezember',
      items: [
        { t: 'JLPT-Grammatik zum Üben', d: 'Jeder Grammatikpunkt aus N5, N4 und N3 hat jetzt Aufgaben und kann in die Lernschlange, genau wie bei Genki. Im Eintrag findest du „Üben“.' },
        { t: 'Keine doppelten Punkte', d: 'Gibt es einen JLPT-Punkt auch bei Genki, zählt nur der Genki-Eintrag. Was du beim JLPT-Punkt schon gelernt hattest, wandert dorthin mit.' },
        { t: 'Grammatik üben nach Stufe', d: 'Unter Grammatik üben kannst du jetzt N5, N4 oder N3 auswählen.' },
      ],
    },
    {
      id: '2026-12-20-karten-markieren', date: '20. Dezember',
      items: [
        { t: 'Wörter aus Karteikarten speichern', d: 'Unbekanntes Wort im Beispielsatz? Markiere es auf der Karte und tippe auf „Vokabel speichern“. Danach machst du an derselben Karte weiter.' },
      ],
    },
    {
      id: '2026-12-20-genki2', date: '20. Dezember',
      items: [
        { t: 'Genki II ist da', d: 'Lektion 13 bis 23 mit Vokabeln, Kanji, Grammatik und Ausdrücken, aufgebaut wie Genki I. In den Listen kannst du nach Genki I, Genki II und Lektion filtern.' },
        { t: 'Üben und Prüfungen zu Genki II', d: 'Zu jeder neuen Lektion gibt es Grammatik-Aufgaben und eine Prüfung mit Hördialogen. Die Prüfung geht wie gewohnt auf, sobald du genug aus der Lektion kannst.' },
        { t: 'Genki II ist geschützt', d: 'In der Web-Version gilt derselbe Freischaltcode wie für Genki I. Hast du ihn schon eingegeben, ist nichts weiter zu tun.' },
      ],
    },
    {
      id: '2026-12-20-ipad-sprechen', date: '20. Dezember',
      items: [
        { t: 'iPad: Antwort sprechen in der App', d: 'Das geht jetzt auch in der App vom Home-Bildschirm: Mikrofon antippen, dann das Mikrofon der japanischen Tastatur. Nach einer Sprechpause prüft die App von selbst.' },
      ],
    },
    {
      id: '2026-12-17-backup', date: '17. Dezember',
      items: [
        { t: 'Einspielen ersetzt alles', d: 'Einstellungen › Sicherung › Einspielen macht dieses Gerät jetzt genau gleich wie das Backup, auch die Lernschlange. Vorher fragt die App nach. Bisher wurde nur ergänzt.' },
      ],
    },
    {
      id: '2026-12-10-diktieren', date: '10. Dezember',
      items: [
        { t: 'Grammatik: Antwort diktieren', d: 'Bei den Grammatik-Aufgaben in „Jetzt wiederholen“ (Umformen, Sag es auf Japanisch) kannst du die Antwort jetzt mit „Diktieren“ neben dem Antwortfeld einsprechen.' },
      ],
    },
    {
      id: '2026-12-09-furigana-2', date: '9. Dezember',
      items: [
        { t: 'Furigana bei 裸足 & Co.', d: 'Wörter, deren Lesung im Wort kürzer wird, haben die Furigana jetzt auch über dem richtigen Kanji: 裸足 (はだ über 裸, し über 足), 切手, 景色, 息子 und ein paar mehr.' },
      ],
    },
    {
      id: '2026-12-09-vorlesen', date: '9. Dezember',
      items: [
        { t: 'Vorlesen: に入る richtig', d: 'Die Vorlese-Stimme sagt bei 部屋に入る oder お風呂に入る jetzt „ni hairu“ statt „ni wa iru“ – auch bei 始まる, 話す & Co. hinter einer Partikel.' },
      ],
    },
    {
      id: '2026-12-09-vergleichen', date: '9. Dezember',
      items: [
        { t: 'Vergleichen: aufgedeckte Karte offen', d: 'Schon aufgedeckte Karten zeigt ⇄ Vergleichen gleich offen statt zugedeckt. Eine kleine Zeile erklärt jetzt: Gelb heißt, das Zeichen kommt im anderen Wort nicht vor.' },
      ],
    },
    {
      id: '2026-12-09-furigana', date: '9. Dezember',
      items: [
        { t: 'Furigana bei 葉書 & Co.', d: 'Auch bei Wörtern wie 葉書 (は über 葉, がき über 書), 入口 oder 場合 stehen die Furigana jetzt genau über dem Kanji, zu dem sie gehören.' },
      ],
    },
    {
      id: '2026-12-08-grammatik', date: '8. Dezember',
      items: [
        { t: 'Grammatik üben: Rückgängig', d: 'Verklickt? Unter Üben › Grammatik üben holt „↶ Rückgängig“ oben (oder Strg+Z) die letzte Aufgabe zurück – auch noch vom Ergebnisbild aus.' },
        { t: 'Lange Sätze mit dem Stift', d: 'Schreibst du einen ganzen Satz ins Antwortfeld, wird er jetzt bis zum Ende erkannt – vorher fiel ab etwa dem achten Zeichen der Rest weg.' },
      ],
    },
    {
      id: '2026-12-04-forum', date: '4. Dezember',
      items: [
        { t: 'Forum: Reihenfolge bleibt ruhig', d: 'Wird ein altes Thema als „besprochen“ markiert, rutscht es nicht mehr nach oben. „Neueste zuerst“ richtet sich nur nach neuen Beiträgen, Antworten und Änderungen.' },
      ],
    },
    {
      id: '2026-12-04-furigana', date: '4. Dezember',
      items: [
        { t: 'Furigana über dem richtigen Kanji', d: 'Bei Wörtern wie 会議 steht die Lesung jetzt genau über dem Kanji, zu dem sie gehört (かい über 会, ぎ über 議). Sonderlesungen wie 今日 bleiben über dem ganzen Wort.' },
        { t: 'Zweite Betonung als Kurve', d: 'Wo man ein Wort auch anders betonen kann, steht neben der Tonhöhenkurve jetzt „auch so üblich“ mit einer kleinen zweiten Kurve statt einer Zahl.' },
      ],
    },
    {
      id: '2026-12-02-marugoto', date: '2. Dezember',
      items: [
        { t: 'Marugoto-Wortlisten importieren', d: 'Vokabel-Listen von der Marugoto-Website (PDF mit Kana, Romaji und Englisch) liest „Speichern › Vokabel-Liste importieren“ jetzt sauber ein – mit passendem Deutsch.' },
      ],
    },
    {
      id: '2026-12-02-kosoado', date: '2. Dezember',
      items: [
        { t: 'これ, この, ここ … klar unterscheidbar', d: 'Die Bedeutung sagt jetzt immer, ob ein Ding, die Form vor einem Nomen oder ein Ort gemeint ist – und ob bei mir, bei dir oder weiter weg.' },
      ],
    },
    {
      id: '2026-12-02-kanji-aehnlich', date: '2. Dezember',
      items: [
        { t: 'Kanji-Quiz mit Verwechslern', d: 'Üben › Kanji-Quiz › „Kanji → Bedeutung“: Die falschen Antworten kommen jetzt von Kanji, die ähnlich aussehen (未 und 末, 待 und 持) – sonst zufällig wie bisher.' },
      ],
    },
    {
      id: '2026-12-02-beispielsatz', date: '2. Dezember',
      items: [
        { t: 'Eigener Beispielsatz wird neu übersetzt', d: 'Ersetzt du im Vokabel-Formular den vorgeschlagenen Beispielsatz durch einen eigenen, holt die App Lesung und Übersetzung jetzt neu.' },
      ],
    },
    {
      id: '2026-12-02-uebernehmen', date: '2. Dezember',
      items: [
        { t: '„Übernehmen“ hängt nicht mehr', d: 'Liegt im Sicherungsordner ein Stand von einem anderen Gerät, der nicht vollständig angekommen ist, fragt die App jetzt nach und bietet „Trotzdem übernehmen“ an.' },
      ],
    },
    {
      id: '2026-12-02-wk-quelle', date: '2. Dezember',
      items: [
        { t: 'WaniKani-Filter findet alles', d: 'Kanji und Wörter aus WaniKani, die es schon aus Genki oder JLPT gibt, tragen jetzt beide Markierungen. Der Filter „WaniKani“ zeigt sie mit.' },
      ],
    },
    {
      id: '2026-12-02-forum-urlaub', date: '2. Dezember',
      items: [
        { t: 'Urlaub zählt im Forum wieder', d: 'Wenn du in der App Urlaub eingetragen hast, bleibt deine 🔥-Zahl im Forum stehen. Nur den Wochen-Joker gibt es dort weiterhin nicht.' },
      ],
    },
    {
      id: '2026-12-02-forum-flamme', date: '2. Dezember',
      items: [
        { t: 'Forum-Flamme ohne Joker', d: 'Die 🔥-Zahl im Forum zählt jetzt nur Tage, an denen du wirklich einen Satz des Tages geschrieben hast. Joker und Urlaub gelten nur noch für die To-dos auf der Startseite.' },
      ],
    },
    {
      id: '2026-12-01-weihnachtszeit', date: '1. Dezember',
      items: [
        { t: 'Es ist Weihnachtszeit', d: 'メリークリスマス – schau dich ruhig ein bisschen um. 🎄' },
      ],
    },
    {
      id: '2026-12-01-leiste-flackern', date: '1. Dezember',
      items: [
        { t: 'Kein Flackern mehr links', d: 'Wenn du beim Wiederholen mit dem Stift schreibst, blinkt im Menü links kein Punkt (z. B. „Unterricht“) mehr auf.' },
      ],
    },
    {
      id: '2026-11-30-faellig-zaehler', date: '30. November',
      items: [
        { t: 'Fällig-Zahl stimmt wieder', d: 'Unter Üben stand bei „Jetzt wiederholen“ manchmal „1 fällig“, obwohl keine Karte kam. Schuld war das Zeichen 々 – es zählt jetzt nicht mehr mit.' },
      ],
    },
    {
      id: '2026-11-30-auswahl-markierung', date: '30. November',
      items: [
        { t: 'Markierungen wandern mit', d: 'Kreist du auf dem Schreibblatt mit „Auswahl“ ein Wort ein und schiebst oder vergrößerst es, gehen die farbigen Markierungen (z. B. lila für Vokabeln) gleich mit.' },
      ],
    },
    {
      id: '2026-11-30-grammatik-lernschlange', date: '30. November',
      items: [
        { t: 'Grammatik wiederholen', d: 'Grammatik kommt wie Wörter in die Lernschlange. Sichere Regeln stehen auf „Kann ich“ und werden nur selten kontrolliert; „Nicht mehr abfragen“ lässt sie ganz in Ruhe.' },
        { t: 'Grammatik üben', d: 'Unter Üben gibt es leichte Genki-I-Aufgaben: Antwort wählen, Satz umformen oder Satz bauen. Sie ersetzen „Übersetzen“ und die wöchentliche Grammatik-Auffrischung.' },
        { t: 'Einmalige Frage beim Start', d: 'Hast du Grammatik früher als „gelernt“ markiert, fragt dich die App einmal, ob sie die Regeln in die Lernschlange legen soll.' },
        { t: 'Prüfungen zählen Grammatik mit', d: 'Bei den Genki-Prüfungen zählt Grammatik jetzt ab dem Moment, in dem sie in deiner Lernschlange liegt.' },
        { t: 'Grammatik beim Nachschlagen', d: 'In „Sätze erkennen“ siehst du bei einem Wort, welche Grammatik darin steckt. Den Satz kannst du als Beispiel für ein Wort merken.' },
      ],
    },
    {
      id: '2026-11-29-kanji-schlange', date: '29. November',
      items: [
        { t: 'Kanji gleich in die Lernschlange', d: 'Setzt du ein Kanji selbst auf „Lernschlange“ (Kanji-Seite oder Markieren in der Stunde), ist es gleich heute dran. Die Kanji-Seite zeigt jetzt, wann es wieder kommt.' },
      ],
    },
    {
      id: '2026-11-29-merkur', date: '29. November',
      items: [
        { t: '水星 heißt jetzt Merkur', d: 'Bei den WaniKani-Vokabeln stand für 水星 (すいせい) „Quecksilber“ – gemeint ist aber der Planet Merkur. Das wird beim nächsten WaniKani-Abgleich von selbst korrigiert.' },
      ],
    },
    {
      id: '2026-11-29-forum-furi-korr', date: '29. November',
      items: [
        { t: 'Furigana im Forum korrigieren', d: 'Stimmt eine Lesung in einem Beitrag oder einer Antwort nicht, tippe darunter auf „Furigana korrigieren“. Deine Korrektur sehen alle in der Gruppe.' },
      ],
    },
    {
      id: '2026-11-29-forum-furigana', date: '29. November',
      items: [
        { t: 'Furigana im Forum', d: 'Beiträge und Antworten in der Gruppe zeigen jetzt die Lesung über den Kanji – wie schon beim Satz des Tages. Ein Wort ohne bekannte Lesung bleibt ohne.' },
      ],
    },
    {
      id: '2026-11-29-betonung', date: '29. November',
      items: [
        { t: 'Betonung geprüft', d: 'Beim Nachsprechen (声) der Genki-Sätze aus Lektion 1–3 zeigt eine Linie, wo die Stimme hoch und tief ist. 17 falsch betonte Sätze sind neu aufgenommen.' },
      ],
    },
    {
      id: '2026-11-29-smalltalk-frage', date: '29. November',
      items: [
        { t: 'Smalltalk-Frage beim Schreiben', d: 'Schreibst du eine Smalltalk-Antwort mit dem Stift, steht die Frage jetzt oben über dem Blatt. Mit „Deutsch“ klappst du die Übersetzung auf.' },
      ],
    },
    {
      id: '2026-11-28-karaoke-takt', date: '28. November',
      items: [
        { t: 'Karaoke-Ball im Takt', d: 'Bei den vertonten Genki-Sätzen sprang der Ball zu früh weiter. Jetzt misst die App, wann im Ton wirklich gesprochen wird – der Ball bleibt beim richtigen Wort.' },
      ],
    },
    {
      id: '2026-11-28-nachsprechen-genki', date: '28. November',
      items: [
        { t: 'Nachsprechen nur mit echter Stimme', d: 'Den Mikro-Knopf zum Nachsprechen gibt es nur noch bei Genki-Sätzen. Nur die sind mit richtiger Betonung aufgenommen, damit du keine falsche Aussprache übst.' },
      ],
    },
    {
      id: '2026-11-28-neu-bremse', date: '28. November',
      items: [
        { t: 'Nicht zu viel Neues auf einmal', d: 'Neue Karten und Einstufen → „Lernen“ haben jetzt eine Tagesgrenze (15). Der Rest kommt an den nächsten Tagen dran. Eigene Wörter und Importe kommen immer sofort.' },
        { t: 'Erst aufholen', d: 'Sind 80 oder mehr Wiederholungen offen, gibt es erst einmal nichts Neues, bis du aufgeholt hast. Beide Zahlen stellst du unter Einstellungen › Lernen ein.' },
      ],
    },
    {
      id: '2026-11-28-karaoke', date: '28. November',
      items: [
        { t: 'Nachsprechen wie Karaoke', d: 'Beim Anhören und Mitsprechen leuchtet das Wort, das gerade gesprochen wird, und ein kleiner Ball hüpft darüber. Zu finden am Mikro-Knopf neben jedem Beispielsatz.' },
        { t: 'Mitsprechen langsamer', d: 'Unter den Knöpfen wählst du das Tempo. „Steigernd“ fängt sehr langsam an und wird mit jeder Runde schneller; das Gerät merkt sich deine Wahl.' },
      ],
    },
    {
      id: '2026-11-28-ohne-scrollen', date: '28. November',
      items: [
        { t: 'Üben ohne Scrollen auf jedem Tablet', d: 'Beim Kanji-Schreiben (auch im Kimon 鬼門) stehen Aufgabe, Lösung, Schreibfeld und Knöpfe nebeneinander – Auflösen und Bewerten ohne Scrollen sichtbar.' },
        { t: 'Lange Karteikarten passen aufs Bild', d: 'Ist eine aufgedeckte Karte zu lang, rückt der Beispielsatz neben die Bedeutung – die Bewerten-Knöpfe bleiben sichtbar.' },
      ],
    },
    {
      id: '2026-11-28-ipad-tastatur', date: '28. November',
      items: [
        { t: 'iPad: Seite bleibt beim Tippen ruhig', d: 'Wenn auf dem iPad die Tastatur aufgeht, rutschen Seitenleiste und obere Leiste nicht mehr weg. Nur der Inhalt rollt kurz zum Feld, danach steht alles wieder da.' },
      ],
    },
    {
      id: '2026-11-28-falsch-abstand', date: '28. November',
      items: [
        { t: 'Falsche Karten kommen später wieder', d: 'Was du nicht wusstest, kommt in derselben Runde erst nach 10 anderen Karten und etwa 10 Minuten wieder. Ist vorher alles durch, kommt es eben etwas früher.' },
      ],
    },
    {
      id: '2026-11-28-mikro-tippen', date: '28. November',
      items: [
        { t: 'Antwort sprechen: erst überlegen', d: 'Bei den Karteikarten hört das Mikro nicht mehr sofort zu. Es erscheint ein großes Mikro-Zeichen – antippen, wenn du so weit bist, dann sprechen.' },
      ],
    },
    {
      id: '2026-11-23-waage-ehrlich', date: '23. November',
      items: [
        { t: 'Wochen-Waage zählt ehrlicher', d: 'Schreiben zählt nur noch, wenn du selbst Japanisch tippst oder mit Stift schreibst – nicht beim Diktieren oder Durchlesen. Hören zählt nur, solange etwas läuft.' },
      ],
    },
    {
      id: '2026-11-23-uebersetzen-saetze', date: '23. November',
      items: [
        { t: 'Übersetzen: klarere deutsche Sätze', d: 'Die deutschen Sätze zeigen jetzt eindeutiger, welche Grammatik gemeint ist – z. B. „Ich habe vor, … zu …“ für 〜つもり statt „ich will“ (das wäre 〜たい).' },
        { t: 'Keine „Dummkopf“-Sätze mehr', d: 'Steht bei einem Adjektiv zuerst ein Nomen wie „der Dummkopf“, nimmt die Übung jetzt das passende Adjektiv („dumm“).' },
      ],
    },
    {
      id: '2026-11-23-uebersetzen-form', date: '23. November',
      items: [
        { t: 'Übersetzen: höflich oder schlicht?', d: 'Über jedem deutschen Satz steht jetzt, ob die Lösung höflich (です/ます) oder schlicht (Wörterbuch-/た-Form) ist – kein Raten mehr zwischen 置きました und 置いた.' },
        { t: 'Kompass: genau deine Auswahl üben', d: 'Wählst du im Kompass „Noch nicht“, „Angefangen“ oder „Sicher“, übt „Übersetzen üben“ genau diese Grammatikpunkte.' },
      ],
    },
    {
      id: '2026-11-23-waage-sprechen', date: '23. November',
      items: [
        { t: 'Wochen-Waage genauer', d: 'Als „Sprechen“ zählt nur noch, wenn das Mikrofon Japanisch hört – deutsches Diktieren (z. B. beim Übersetzen ins Deutsche) zählt wie die Übung selbst.' },
      ],
    },
    {
      id: '2026-11-23-kompass-n5', date: '23. November',
      items: [
        { t: 'Kompass jetzt auch für N5', d: 'Grammatik › „Kompass“ zeigt oben N5 und N4 nebeneinander mit Fortschritt – antippen wechselt die Stufe. Die Wochen-Waage steht jetzt unter „Deine Sammlung“.' },
      ],
    },
    {
      id: '2026-11-22-satz-75', date: '22. November',
      items: [
        { t: 'Satz des Tages: noch mehr Platz', d: 'Dein Satz in der Gruppen-Challenge darf jetzt bis zu 75 Zeichen lang sein statt 60.' },
      ],
    },
    {
      id: '2026-11-22-kompass-waage', date: '22. November',
      items: [
        { t: 'N4-Kompass 羅針盤', d: 'Grammatik › „N4-Kompass“ zeigt, welche Grammatik du selbst bilden kannst: ein ● pro richtigem Übersetzen, Umformen oder eigenem Satz, ab 3 sicher.' },
        { t: 'Wochen-Waage 天秤', d: 'Neuer Block auf der Startseite: wie viele Minuten du diese Woche gelesen, geschrieben, gehört und gesprochen hast – mit Tipp, was zu kurz kommt.' },
      ],
    },
    {
      id: '2026-11-22-durchsagen', date: '22. November',
      items: [
        { t: 'Durchsagen verstehen 案内', d: 'Hören › Reiter „Durchsagen“: echte Ansagen und Gespräche von YouTube – Bahnsteig, Shinkansen, Flughafen, Hotel. Hören, Fragen beantworten, Lösung zeigen.' },
        { t: 'Nur hören, nicht mitlesen', d: 'Das Video ist anfangs verschwommen, weil im Bild oft die Antworten stehen. „Bild zeigen“ macht es scharf; danach stufst du dich selbst ein: richtig oder nochmal.' },
      ],
    },
    {
      id: '2026-11-22-nachsprechen', date: '22. November',
      items: [
        { t: 'Sätze nachsprechen 声', d: 'Neben jedem Beispielsatz sitzt ein Mikrofon: Satz anhören (auch langsam), dreimal laut mitsprechen, dann selbst vorlesen – die App zeigt farbig, was sie verstanden hat.' },
        { t: 'Ganze Genki-Lektion', d: 'Grammatik › „Zum Hören“ unter einer Genki-Lektion › „Sätze nachsprechen“ geht alle Beispielsätze der Lektion nacheinander durch.' },
      ],
    },
    {
      id: '2026-11-22-im-forum-teilen', date: '22. November',
      items: [
        { t: 'Tagebuch im Forum teilen', d: 'Anwenden › Tagebuch-Eintrag oder Smalltalk-Antwort öffnen, oben „Im Forum teilen“ tippen: Text, Handschrift als Bild und deine neuen Wörter stehen gleich im Beitrag.' },
        { t: 'Wörter übernehmen', d: 'Die anderen sehen deinen Eintrag in der Gruppe und können die angehängten Wörter mit einem Tipp in ihre eigene Sammlung übernehmen.' },
      ],
    },
    {
      id: '2026-11-22-pruefung-schnell', date: '22. November',
      items: [
        { t: 'Prüfungen starten sofort', d: 'Minitests und große Prüfungen (Üben › Prüfungen) brauchten mit vielen Wörtern teils über eine Minute zum Starten – jetzt geht es in etwa einer Sekunde.' },
      ],
    },
    {
      id: '2026-11-22-antwort-sprechen', date: '22. November',
      items: [
        { t: 'Antwort sprechen 🎤', d: 'Karteikarten Deutsch → Japanisch: Unter der Karte das Mikrofon wählen, dann hört die App gleich zu und prüft, was du sagst – gleich ausgesprochene Wörter zählen auch.' },
        { t: 'Nicht erkannt?', d: 'Liegt die Erkennung daneben, sprichst du einfach nochmal oder deckst auf. Braucht Chrome oder Edge mit Internet und Mikrofon.' },
      ],
    },
    {
      id: '2026-11-22-verpasste-tage', date: '22. November',
      items: [
        { t: 'Ein paar Tage Pause gemacht?', d: 'Hast du Tage verpasst, fragt die App beim Öffnen gleich, ob du sie überspringen willst – mit beiden Zahlen: was jetzt fällig ist und wie viel danach übrig bleibt.' },
      ],
    },
    {
      id: '2026-11-22-kanji-herkunft', date: '22. November',
      items: [
        { t: 'Woher kommt ein Kanji? 字源', d: 'Jede Kanji-Seite zeigt jetzt „Herkunft“: wie das Zeichen früher aussah, aus welchen Teilen es besteht (Sinn- oder Klangteil) und was dahintersteckt.' },
        { t: 'Sorgfältig geprüft', d: 'Die Erklärungen stützen sich auf mehrere Quellen; N5 bis N3 und Genki wurden doppelt geprüft. Unsichere Deutungen sind als „umstritten“ markiert.' },
      ],
    },
    {
      id: '2026-11-22-sprechtempo', date: '22. November',
      items: [
        { t: 'Sprechtempo verständlich', d: 'Einstellungen › Persönlich › Sprechtempo zeigt jetzt „langsam“, „normal“ oder „schnell“ statt nur einer Zahl – 1,0 ist das normale Tempo.' },
      ],
    },
    {
      id: '2026-11-22-kimon', date: '22. November',
      items: [
        { t: '鬼門 Kimon – deine Sorgenwörter', d: 'Üben › Kimon zeigt die Wörter, die du am häufigsten nicht gewusst hast (ab 15 Fehlern). „Diese üben“ startet eine Runde nur mit ihnen.' },
      ],
    },
    {
      id: '2026-11-22-runde-zaehlen', date: '22. November',
      items: [
        { t: 'Runden zählen Karten, nicht Durchgänge', d: 'Oben steht „Karte 6 von 20“. Nicht Gewusstes kommt als „Wiederholung“ zurück, statt die Gesamtzahl wachsen zu lassen.' },
        { t: 'Klarer Abschluss', d: 'Am Ende siehst du, wie viele Karten du auf Anhieb wusstest, wie viele erst beim Wiederholen – und welche daneben gingen.' },
        { t: 'Konjugieren zählt richtig', d: 'Wer bei „Auswahl“ über „Eintrag öffnen“ kurz rausging, bekam die Karte danach fälschlich als falsch gezählt. Behoben.' },
      ],
    },
    {
      id: '2026-11-22-konjugieren-zurueck', date: '22. November',
      items: [
        { t: 'Konjugieren: Rückgängig', d: 'Verklickt? Unter Üben › Konjugieren steht nach jeder Bewertung oben „↶ Rückgängig“ (oder Strg+Z) – die letzte Karte kommt zurück, auch die Auswertung am Ende.' },
      ],
    },
    {
      id: '2026-11-22-torii', date: '22. November',
      items: [
        { t: 'Torii statt Flammen ⛩', d: 'In der Wochenleiste im Startkasten steht für jeden geschafften Tag jetzt ein rotes Torii mit kleinen goldenen Funken. Der Wochen-Joker ist ein eisblaues Torii.' },
      ],
    },
    {
      id: '2026-11-22-forum-offen', date: '22. November',
      items: [
        { t: 'Forum: offene Themen zuerst', d: 'In der Gruppe (Gedankenwolke oben) gibt es neben der Suche eine Auswahl: „Offene zuerst“ zeigt noch nicht besprochene Themen oben, „Nur offene“ blendet Besprochenes aus.' },
      ],
    },
    {
      id: '2026-11-22-ipad-tastatur', date: '22. November',
      items: [
        { t: 'iPad: Seite rutscht nicht mehr weg', d: 'Beim Eintippen der Antwort in der Lernschlange blieb die Seite oft nach oben verschoben. Jetzt rückt sie zurück; die Tastatur kommt erst beim Tippen ins Feld.' },
      ],
    },
    {
      id: '2026-11-18-heute-leiste', date: '18. November',
      items: [
        { t: '今日 jetzt oben im Startkasten', d: 'Deine Tages-To-dos stehen als schmale Leiste unten im blauen Begrüßungskasten. Antippen führt zur Übung, der Stift rechts öffnet „Meine To-dos“.' },
        { t: 'Neues Zeichen für den Joker', d: 'Rettet der Wochen-Joker deine Reihe, steht in der Woche jetzt eine eingefrorene Flamme. Urlaubstage behalten die Schneeflocke ❄️.' },
        { t: 'Genki-Prüfungen kürzer', d: 'Unter dem Genki-Lernstand stehen die Prüfungen nur noch als L1, L2 … – grün mit Haken heißt bestanden. ∞ ist die Gesamtprüfung, Details beim Darüberfahren.' },
      ],
    },
    {
      id: '2026-11-18-einstufen-aktiv', date: '18. November',
      items: [
        { t: 'Ausdrücke auch aktiv einstufen', d: 'Der Einstufen-Knopf bei Ausdrücken und Vokabeln zählt jetzt beide Richtungen. Ist das Lesen fertig, öffnet er gleich „DE → JP“.' },
      ],
    },
    {
      id: '2026-11-16-satz-stimmen', date: '16. November',
      items: [
        { t: 'Genki-Beispielsätze mit echten Stimmen', d: 'Die Beispielsätze der Genki-Vokabeln werden jetzt mit denselben natürlichen Stimmen wie in den Prüfungen vorgelesen – auf der Vokabel-Seite und den Karteikarten.' },
      ],
    },
    {
      id: '2026-11-16-gullideckel', date: '16. November',
      items: [
        { t: 'Gullideckel sammeln マンホール', d: 'Für jeden Meilenstein (z. B. 10 Kanji „Kann ich“) gibt es einen Gullideckel aus Japan – einen für jede der 47 Präfekturen. Was du schon geschafft hast, zählt sofort.' },
        { t: 'Deine Japan-Karte', d: 'Die Kachel unter den Schnellaktionen öffnet deine Japan-Karte. Darunter stehen alle Deckel mit ihrem Meilenstein.' },
      ],
    },
    {
      id: '2026-11-16-pruefung-stimmen', date: '16. November',
      items: [
        { t: 'Natürliche Stimmen in den Prüfungen', d: 'Die Hörgespräche in den Prüfungen (試験) sprechen jetzt japanische KI-Stimmen mit richtigem Tonfall – mehrere Sprecher statt der Computerstimme.' },
      ],
    },
    {
      id: '2026-11-16-verb-muster', date: '16. November',
      items: [
        { t: 'Verben mit Partikel – öfter gefunden', d: 'Eigene Verben bekommen ihr Partikel-Muster (人に会う) jetzt auch in der ます-Form, nur in Kana oder mit anderem Kanji aus den Paketen.' },
        { t: 'Partikel selbst eintragen', d: 'Im Vokabel-Formular (Ausführlich) gibt es bei Verben wieder das Feld „Mit Partikel“, z. B. 人に会う = jemanden treffen.' },
        { t: 'Filter „Verben ohne Partikel“', d: 'Vokabeln › Wortart › „Verben ohne Partikel“ zeigt, wo noch ein Muster fehlt.' },
      ],
    },
    {
      id: '2026-11-16-deutsch-auswahl', date: '16. November',
      items: [
        { t: 'Besseres Deutsch beim Ausfüllen', d: '„Automatisch ausfüllen“ im Vokabel-Formular wählt jetzt eine deutsche Bedeutung, die zur Wortart passt (練習 → Übung statt üben) und bevorzugt kurze Wörter.' },
        { t: 'Andere Bedeutung antippen', d: 'Unter dem Feld „Deutsch“ stehen nach dem Ausfüllen die weiteren Bedeutungen aus dem Wörterbuch – ein Tipp, und sie steht im Feld.' },
      ],
    },
    {
      id: '2026-11-16-forum-neueste', date: '16. November',
      items: [
        { t: 'Forum: Neuestes oben', d: 'Alle Beiträge der Gruppe in einer Liste: Was zuletzt geschrieben, beantwortet oder geändert wurde, steht oben. 💬/💡 steht nur noch im Beitrag.' },
      ],
    },
    {
      id: '2026-11-16-satzbau-kaestchen', date: '16. November',
      items: [
        { t: 'Satzbau-Aufgaben klarer', d: 'In den Prüfungen sind die Lücken bei ★-Aufgaben jetzt Kästchen statt Striche. Die vier Antworten kommen in die vier Kästchen – gesucht ist das ★-Kästchen.' },
      ],
    },
    {
      id: '2026-11-16-pruefungen', date: '16. November',
      items: [
        { t: 'Prüfungen 試験', d: 'Ab 85 % einer Genki-Lektion gibt es einen Minitest, für Genki gesamt und JLPT N5–N3 eine große Prüfung – unter Üben › Prüfungen und auf der Startseite.' },
        { t: 'Wie beim JLPT', d: 'Vier Teile – Vokabeln, Grammatik, Hören und Kanji – mit je vier Antworten zum Antippen. Keine Uhr: Du kannst jederzeit pausieren, jede Antwort wird gespeichert.' },
        { t: 'Abzeichen 合格', d: 'Ab 80 % (und mindestens 60 % in jedem Teil) bekommst du das Abzeichen. Am Ende fragt die App, ob deine Fehler zurück in die Lernschlange sollen.' },
      ],
    },
    {
      id: '2026-11-16-kreuz-mitte', date: '16. November',
      items: [
        { t: 'Kreuz in der Strichfolge mittig', d: 'Die Hilfslinien hinter der Kanji- und Kana-Animation liegen jetzt genau in der Mitte – so lässt sich viel leichter nachzeichnen.' },
      ],
    },
    {
      id: '2026-11-15-wk-eigene', date: '15. November',
      items: [
        { t: 'Eigene Bedeutungen aus WaniKani', d: 'Hast du bei WaniKani unter „User Synonyms“ eine eigene Bedeutung eingetragen, wird sie zum Deutsch der Vokabel – sofort mit Pakete › WaniKani › „Abgleichen“.' },
      ],
    },
    {
      id: '2026-11-14-kana-schreiben', date: '14. November',
      items: [
        { t: 'Kana schreiben', d: 'Hiragana und Katakana mit dem Stift üben: Strichfolge ansehen, nachspuren, dann aus dem Kopf schreiben. Zu finden unter Üben › Kana schreiben.' },
        { t: '„Kana üben“ auf der Startseite', d: 'Unter Einstellungen › Lernen einschalten, dann steht „Kana üben“ oben im Begrüßungsbereich. Fällige Kana kommen auch in „Jetzt wiederholen“.' },
      ],
    },
    {
      id: '2026-11-14-hoeren-ziel', date: '14. November',
      items: [
        { t: 'Listening: Hör-Kette oder Shun', d: 'Beim Tagesziel „Listening“ auf der Startseite wählst du jetzt „Hör-Kette“ oder „Shun“. Die Minuten aus beiden zählen zusammen.' },
        { t: 'Listening selbst abhaken', d: 'Hast du etwas ganz anderes auf Japanisch gehört? Dann tipp einfach auf das Kästchen vor „Listening“.' },
      ],
    },
    {
      id: '2026-11-14-ipad-stift', date: '14. November',
      items: [
        { t: 'Handschrift-Erkennung auf älteren iPads', d: 'Auf iPads mit älterem iPadOS kam beim Schreiben mit dem Stift kein Vorschlag. Das sollte jetzt klappen – überall, wo du mit dem Stift schreibst und erkennen lässt.' },
      ],
    },
    {
      id: '2026-11-14-unterricht-tippen', date: '14. November',
      items: [
        { t: 'Erkennen beim Tippen', d: 'In getippten Notizen ein Wort markieren → „Erkennen“: zeigt passende Vokabeln und Grammatik, ein Tipp verknüpft sie.' },
        { t: 'Neue Stunde mit deinem Kurs', d: 'Eine neue Unterrichtsstunde übernimmt den Kursnamen aus den Einstellungen. Das Lehrbuch darf leer bleiben („– kein Lehrbuch –“).' },
      ],
    },
    {
      id: '2026-11-14-keine-hausaufgaben', date: '14. November',
      items: [
        { t: 'Keine Hausaufgaben eintragen', d: 'Unter Unterricht › Stunde › Hausaufgaben kannst du „Es gibt keine Hausaufgaben“ antippen – die Stunde zeigt dann einen grünen Haken statt leer zu bleiben.' },
      ],
    },
    {
      id: '2026-11-14-ono-haekchen', date: '14. November',
      items: [
        { t: 'Onomatopoesie beim Eintragen', d: 'Im Vokabel-Formular (Ausführlich) steht neben der Wortart „＋ Onomatopoesie“. Das Häkchen setzt sich beim Eintippen von selbst – z. B. Adverb und Onomatopoesie zugleich.' },
      ],
    },
    {
      id: '2026-11-14-doppelte', date: '14. November',
      items: [
        { t: 'Keine doppelten Wörter mehr', d: 'Stand ein Wort zweimal in deinen Vokabeln (z. B. ゆっくり aus Genki und aus JLPT N5), wird es jetzt zu einem zusammengelegt – dein Lernstand bleibt.' },
      ],
    },
    {
      id: '2026-11-14-vergleichen-rechts', date: '14. November',
      items: [
        { t: 'Vergleichen ist umgezogen', d: 'Das Vergleichen-Symbol (⇄) steht jetzt oben rechts direkt neben „Speichern“ bei den anderen Symbolen.' },
      ],
    },
    {
      id: '2026-11-14-onomatopoesie', date: '14. November',
      items: [
        { t: 'Onomatopoesie (オノマトペ)', d: 'Lautwörter wie ドキドキ oder わくわく heißen jetzt „Onomatopoesie“ – zu finden unter Vokabeln › Wortart ganz unten.' },
        { t: 'Eigener Reiter bei Ausdrücke', d: 'Unter Ausdrücke gibt es den Reiter „Onomatopoesie“: alle Lautwörter auf einen Blick, mit Lernen-Knopf.' },
        { t: '10 Lautwörter im N5-Paket', d: 'Das N5-Paket bringt jetzt zehn bekannte Lautwörter mit, z. B. ペコペコ (Riesenhunger) und ペラペラ (fließend sprechen).' },
        { t: 'Gruppen in einer Zeile', d: 'Die Gruppen unter Ausdrücke stehen wieder in einer Zeile – zur Seite schieben, um alle zu sehen.' },
      ],
    },
    {
      id: '2026-11-14-zeigen-besprochen', date: '14. November',
      items: [
        { t: '„Besprochen“ auch bei 💡', d: 'In der Gruppe kann man jetzt auch „Zum Zeigen“-Beiträge als besprochen markieren – sie rutschen dann unten zu „Besprochen“.' },
      ],
    },
    {
      id: '2026-11-14-update-oben', date: '14. November',
      items: [
        { t: 'Update-Knopf ganz oben', d: '„Nach Update suchen“ steht jetzt direkt oben in den Einstellungen – kein Runterscrollen mehr.' },
      ],
    },
    {
      id: '2026-11-14-versionsnummer', date: '14. November',
      items: [
        { t: 'Versionsnummer zum Hochzählen', d: 'Oben in der Titelleiste steht jetzt „Version …“ mit einer einfachen Nummer, die mit jedem Update wächst. Auch in den Einstellungen unter „Web-App“.' },
      ],
    },
    {
      id: '2026-11-14-lernstufen', date: '14. November',
      items: [
        { t: 'Lernstufen auf einen Blick', d: 'Fahr unter „Deine Sammlung“ mit Maus oder Stift über eine Kachel: Du siehst, wie viele Einträge keimen, wachsen, blühen oder schon sitzen.' },
      ],
    },
    {
      id: '2026-11-14-import-entwurf', date: '14. November',
      items: [
        { t: 'Wortliste geht nicht mehr verloren', d: 'Beim Vokabel-Import wird deine bearbeitete Liste laufend zwischengespeichert. Geht die App aus Versehen zu, machst du unter Importieren einfach weiter.' },
      ],
    },
    {
      id: '2026-11-14-vorlesen-auto', date: '14. November',
      items: [
        { t: 'Wort beim Aufdecken vorlesen', d: 'Karteikarten lesen das Wort beim Umdrehen einmal vor, wie bei WaniKani. Einschalten mit „Auto“ neben dem Lautsprecher unter der Karte oder in den Einstellungen.' },
      ],
    },
    {
      id: '2026-11-14-kanji-im-wort', date: '14. November',
      items: [
        { t: 'Jedes Kanji eines Wortes erklärt', d: 'Bei einer Vokabel steht rechts unter „Kanji in diesem Wort“ jedes Kanji mit Bedeutung und Lesungen – auch noch nicht gespeicherte (mit „＋ Aufnehmen“).' },
      ],
    },
    {
      id: '2026-11-14-kleine-striche', date: '14. November',
      items: [
        { t: 'Kleine Striche mit dem Stift', d: 'Dakuten (゛), der Kreis bei ぽ und Kommas bleiben jetzt sichtbar und werden beim Erkennen zuverlässiger gelesen.' },
      ],
    },
    {
      id: '2026-11-14-forum-geraete', date: '14. November',
      items: [
        { t: 'Gruppe auf Handy und Tablet', d: 'Mehrere Geräte zählen jetzt als eine Person – Flamme und Avatar bleiben gleich. Die Gruppe fragt einmal „Bist du das?“, sonst ⋯ › Meine anderen Geräte.' },
      ],
    },
    {
      id: '2026-11-14-satz-60', date: '14. November',
      items: [
        { t: 'Satz des Tages: mehr Platz', d: 'Dein Satz im Forum darf jetzt bis zu 60 Zeichen lang sein statt 40 – genug Raum für einen etwas längeren Satz.' },
      ],
    },
    {
      id: '2026-11-12-adj-no', date: '12. November',
      items: [
        { t: 'Mehr Abwechslung bei „Adjektiv + の“', d: 'Die Übungssätze wechseln jetzt auch die Adjektive (groß/klein, neu/alt …) und haben fünf verschiedene Satzarten statt immer „teuer – gibt es was Billigeres?“.' },
      ],
    },
    {
      id: '2026-11-12-lautmalerei-karten', date: '12. November',
      items: [
        { t: 'Lautmalerei üben', d: 'Karteikarten und Einstufen haben jetzt auch das Feld „Wortart“ – dort „Lautmalerei“ wählen, und du übst nur Wörter wie ごろごろ oder わくわく.' },
      ],
    },
    {
      id: '2026-11-12-lautmalerei', date: '12. November',
      items: [
        { t: 'Lautmalerei (オノマトペ)', d: 'Wörter wie ごろごろ, わくわく oder ドキドキ bekommen von selbst das Schlagwort „lautmalerei“ – auch deine eigenen und alle, die du schon hast.' },
        { t: 'Danach filtern', d: 'Unter Vokabeln › Wortart ganz unten „Lautmalerei“ wählen: Dann siehst du nur diese Wörter.' },
      ],
    },
    {
      id: '2026-11-09-zettel-farben', date: '9. November',
      items: [
        { t: 'Zettel in deiner Farbe', d: 'Unter Sticker › Zettel steht jede Art nur noch einmal – die Farbe wählst du mit den Punkten darüber.' },
        { t: 'Nachträglich umfärben', d: 'Einen aufgeklebten Zettel antippen: Unter ihm erscheinen die Farbpunkte. Was du darauf geschrieben hast, bleibt stehen.' },
      ],
    },
    {
      id: '2026-11-09-wort-kanji', date: '9. November',
      items: [
        { t: 'Sticker für Kanji-Wörter', d: 'Sticker › Zettel › „Wort · 1–4 Kanji“: ein Kästchen je Kanji mit Zeile für seine Bedeutung, unten Lesung und Bedeutung des Wortes.' },
      ],
    },
    {
      id: '2026-11-09-suche-leeren', date: '9. November',
      items: [
        { t: 'Suche räumt sich auf', d: 'Die Suche oben wird leer, sobald du fertig bist: Treffer angetippt, daneben getippt, Esc oder auf eine andere Seite gewechselt.' },
      ],
    },
    {
      id: '2026-11-09-einstellungen', date: '9. November',
      items: [
        { t: 'Einstellungen aufgeräumt', d: 'Unter Einstellungen steht jede Einstellung in einer Zeile mit Schalter rechts – halb so lang. Seltenes wie Kanji oder Urlaubsmodus klappst du bei Bedarf auf.' },
        { t: 'Quellen als Farbpunkte', d: 'Deine Quellen (Genki, Unterricht …) sind kleine Farbknöpfe – antippen zum Ändern. Erweiterung, Android-App und Web-App stehen gesammelt unter „Geräte“.' },
      ],
    },
    {
      id: '2026-11-09-tempo', date: '9. November',
      items: [
        { t: 'Vokabeln öffnen schneller', d: 'Der Wechsel zur Vokabelliste (und von dort weg) hakt nicht mehr, auch bei tausenden Wörtern – die Karten weiter unten laden unmerklich nach.' },
      ],
    },
    {
      id: '2026-11-09-verb-import', date: '9. November',
      items: [
        { t: 'Partikeln auch für importierte Verben', d: 'Verben aus Wortlisten und geteilten Paketen zeigen jetzt beim Abfragen das Partikel-Muster (z. B. 人に会う) und ob es ein う-, る- oder unregelmäßiges Verb ist.' },
        { t: 'Muster aus deinem Satz', d: 'Steht ein Verb in keinem Paket (z. B. 散歩する), nimmt die App das Muster aus deinem Beispielsatz: 公園を散歩します → 公園を散歩する.' },
        { t: 'Verbklasse berichtigt', d: 'Selbst getippte Verben wie 片付ける wurden manchmal als う-Verb angezeigt – das ist korrigiert, auch bei schon gespeicherten.' },
      ],
    },
    {
      id: '2026-11-09-suche-stift', date: '9. November',
      items: [
        { t: 'Suchen mit dem Stift', d: 'In jedem Suchfeld (oben, in den Listen, im Forum …) sitzt rechts ein kleiner Stift: antippen, Wort hineinschreiben – die Suche startet von selbst.' },
      ],
    },
    {
      id: '2026-11-09-vergleichen', date: '9. November',
      items: [
        { t: 'Zwei Wörter vergleichen', d: 'Knopf ⇄ oben neben der Suche (oder Taste V): links steht, was du gerade siehst, rechts suchst du ein zweites Wort oder Kanji – der Unterschied ist gelb.' },
      ],
    },
    {
      id: '2026-11-09-paket-reste', date: '9. November',
      items: [
        { t: 'Keine doppelten JLPT-Wörter mehr', d: 'Alte Reste früherer JLPT-Pakete (z. B. こくせき zusätzlich zu 国籍, nur auf Englisch) räumt die App jetzt selbst auf – dein Lernstand wandert zum verbliebenen Wort.' },
      ],
    },
    {
      id: '2026-11-09-kanji-woerter', date: '9. November',
      items: [
        { t: 'Vom Kanji zur Vokabel', d: 'Auf einer Kanji-Seite unter „Wörter“: Wörter mit einem kleinen › hast du als Vokabel – antippen öffnet sie.' },
      ],
    },
    {
      id: '2026-11-09-challenge-archiv', date: '9. November',
      items: [
        { t: 'Frühere Challenges', d: 'Unten in der Täglichen Gruppen-Challenge: „Frühere Challenges ansehen“ zeigt die Aufgaben der letzten Tage mit allen Sätzen.' },
        { t: 'Furigana bleiben', d: 'Hast du die Lesung deines Satzes korrigiert und änderst danach den Text, bleibt deine Korrektur erhalten.' },
      ],
    },
    {
      id: '2026-11-09-grosses-woerterbuch', date: '9. November',
      items: [
        { t: 'Seltenere Wörter ausfüllen', d: 'Findet „Automatisch ausfüllen“ ein Wort nicht (z. B. キャンプ場), kannst du dort gleich das große Wörterbuch laden – danach füllt die App aus.' },
      ],
    },
    {
      id: '2026-11-09-forum-markieren', date: '9. November',
      items: [
        { t: 'Markieren im Forum', d: 'Auch in der Gruppe und in der Täglichen Gruppen-Challenge: Japanisches Wort markieren → „Vokabel speichern“ oder „Sätze erkennen“.' },
      ],
    },
    {
      id: '2026-11-09-furigana-korrigieren', date: '9. November',
      items: [
        { t: 'Furigana korrigieren', d: 'Falsche Lesung in der Challenge? Bei deinem Satz über „Bearbeiten“, bei anderen über den kleinen Link darunter. Alle sehen deine Korrektur.' },
      ],
    },
    {
      id: '2026-11-09-furigana-endung', date: '9. November',
      items: [
        { t: 'Richtigere Furigana', d: 'Nach Wörtern in Katakana stimmt die Lesung jetzt öfter: キャンプ場 (じょう), ドイツ人 (じん), コーヒー店 (てん).' },
      ],
    },
    {
      id: '2026-11-09-challenge-glitzer', date: '9. November',
      items: [
        { t: 'Furigana in der Challenge', d: 'Über den Sätzen in der Täglichen Gruppen-Challenge stehen jetzt Furigana – auch über deinem eigenen.' },
        { t: 'Wer heute schon dabei war', d: 'In der Challenge-Zeile erscheinen die Avatare aller, die heute geschrieben haben, mit ihrer 🔥 darunter – schon ab dem ersten Tag.' },
        { t: 'Mehr Glanz', d: 'Die Challenge-Zeile ist größer und glitzert ein bisschen, damit du sie nicht übersiehst.' },
      ],
    },
    {
      id: '2026-11-09-tour-kurz', date: '9. November',
      items: [
        { t: 'Kürzere Hilfe', d: 'Das „?“ oben erklärt jede Seite jetzt nur noch mit den wichtigsten zwei, drei Schritten.' },
      ],
    },
    {
      id: '2026-11-09-forum-kaestchen-2', date: '9. November',
      items: [
        { t: 'Themen wieder als Kästchen', d: 'Die Forum-Themen sehen wieder aus wie vorher: mit Datum, bis zu drei Zeilen Text und den Verknüpfungen.' },
        { t: 'Challenge als schmale Zeile', d: 'Die Tägliche Gruppen-Challenge ist oben nur noch eine Zeile mit dem Anstoß und deiner 🔥. Antippen klappt sie auf.' },
        { t: 'Erst schreiben, dann lesen', d: 'Die Sätze der anderen sind verwischt, bis du deinen eigenen geschrieben hast. Die Geschichte am Wochenende siehst du immer ganz.' },
      ],
    },
    {
      id: '2026-11-09-handy-woche', date: '9. November',
      items: [
        { t: 'Deine Woche auch am Handy', d: 'Auf der Handy-Startseite steht unter „Jetzt wiederholen“ die Woche Mo bis So mit 🔥 für jeden Tag mit Wiederholen und ❄️ für Joker oder Urlaub.' },
      ],
    },
    {
      id: '2026-11-09-gesamt-flamme', date: '9. November',
      items: [
        { t: 'Große 🔥 in der 今日-Karte', d: 'Neben „今日 · Heute“ zählt eine Flamme, wie viele Tage in Folge du alle To-dos geschafft hast.' },
        { t: 'Deine Woche auf einen Blick', d: 'Darunter steht Mo bis So: 🔥 für jeden geschafften Tag, ❄️ wenn Joker oder Urlaub deine Serie gehalten haben.' },
      ],
    },
    {
      id: '2026-11-09-gruppen-challenge', date: '9. November',
      items: [
        { t: 'Gruppen-Challenge', d: 'Der Satz des Tages steht jetzt als farbiges Banner oben im Forum – mit deiner Flamme groß daneben und wie viele heute schon dabei sind.' },
        { t: 'Alle Sätze auf einen Blick', d: 'Die Sätze der anderen siehst du sofort, nicht erst nach deinem eigenen. Dein Satz steht oben.' },
        { t: 'Themen übersichtlicher', d: 'Die Themen sind nach Redebedarf und Zum Zeigen sortiert, eine Zeile pro Thema. Besprochenes klappt man bei Bedarf auf, neue Themen startest du über „＋ Neues Thema“.' },
      ],
    },
    {
      id: '2026-11-09-satz-des-tages', date: '9. November',
      items: [
        { t: 'Satz des Tages im Forum', d: 'Ganz oben im Forum steht jetzt eine Karte: Jeden Tag schreibst du einen japanischen Satz, höchstens 40 Zeichen, zu einem Anstoß für alle.' },
        { t: 'Jeder Tag anders', d: 'Mo und Do ein Wort, Di eine Frage, Mi ein Grammatikmuster, Fr ein Satz über deinen Tag.' },
        { t: 'Am Wochenende eine Geschichte', d: 'Samstag und Sonntag schreibt ihr zusammen eine Geschichte: Jede macht mit einem Satz am neuesten Satz weiter.' },
        { t: '🔥 in der 今日-Karte', d: 'Ab dem zweiten Tag in Folge steht 🔥 mit der Zahl der Tage neben dem To-do. Ein grauer Hinweis erinnert an den offenen Satz des Tages.' },
        { t: 'Joker und Urlaubsmodus', d: 'Einen Tag verpasst? Pro Woche hält ein Joker deine Serie. Im Urlaubsmodus bleibt sie ebenfalls erhalten.' },
      ],
    },
    {
      id: '2026-11-08-handy-ansicht-3', date: '8. November',
      items: [
        { t: 'Üben und Anwenden am Handy', d: 'Auf der Handy-Startseite führen zwei große Felder direkt zu allen Übungen und zu Tagebuch und Smalltalk.' },
      ],
    },
    {
      id: '2026-11-08-auto-abgleich', date: '8. November',
      items: [
        { t: 'Geräte gleichen sich selbst ab', d: 'Das andere Gerät holt sich deinen neuen Stand jetzt von selbst. Gefragt wird nur noch, wenn du auf beiden etwas geändert hast.' },
      ],
    },
    {
      id: '2026-11-08-handy-ansicht-2', date: '8. November',
      items: [
        { t: 'Prognose auch am Handy', d: 'Im blauen Kasten der Handy-Startseite zeigt das kleine Balken-Symbol oben rechts, wie viele Karten in den nächsten 7 Tagen fällig werden.' },
      ],
    },
    {
      id: '2026-11-08-handy-ansicht', date: '8. November',
      items: [
        { t: 'Eigene Ansicht fürs Handy', d: 'Am Handy zeigt die Startseite jetzt nur das Wichtigste: einen Ring mit deinen fälligen Karten, Forum, Konjugieren, Lückensätze und Lesen/Hören.' },
        { t: 'Leiste unten', d: 'Unten tippst du direkt zu Grammatik, Vokabeln, Kanji und Ausdrücken. Alles andere findest du wie gewohnt im Menü ☰.' },
        { t: 'Lieber wie am Tablet?', d: 'Ganz unten im Menü ☰ stellst du die Ansicht auf „Standard“. Das gilt nur für dieses Handy, das Tablet bleibt, wie es ist.' },
      ],
    },
    {
      id: '2026-11-08-handy-menu', date: '8. November',
      items: [
        { t: 'Menü am Handy geht wieder', d: 'Am Handy war das Menü (☰ oben links) grau und ließ sich nicht antippen. Jetzt kannst du darüber wieder jede Seite öffnen.' },
      ],
    },
    {
      id: '2026-11-07-pausieren', date: '7. November',
      items: [
        { t: 'Verpasste Tage überspringen', d: 'Einen Tag nicht geschafft? Im blauen Kasten der Startseite erscheint ein Rückspul-Symbol: ein Klick, und es geht weiter, als hättest du nichts verpasst.' },
        { t: 'Urlaubsmodus', d: 'Länger weg? Unter Einstellungen › Lernen den Urlaubsmodus starten – solange wird nichts neu fällig, und danach geht es genau da weiter, wo du aufgehört hast.' },
      ],
    },
    {
      id: '2026-11-07-startseite-bereiche', date: '7. November',
      items: [
        { t: 'Startseite: Bereiche verschieben', d: 'Unten auf der Startseite „Startseite anpassen“: Jeder Bereich hat oben ↑/↓ zum Verschieben und ✕ zum Ausblenden. „Zurücksetzen“ holt alles zurück.' },
      ],
    },
    {
      id: '2026-11-07-konjugieren-auswahl', date: '7. November',
      items: [
        { t: 'Konjugieren mit Auswahl', d: 'Unter Üben › Konjugieren kannst du jetzt aus vier Antworten wählen. Die falschen sind typische Fehler wie 飲みて oder 高いでした, du musst also wirklich die Regel kennen.' },
        { t: 'Oder selbst schreiben', d: '„Schreiben“ gibt dir das Antwortfeld mit Stift oder Tastatur, die App prüft deine Form.' },
        { t: 'Start bei irgendeiner Form', d: 'Die Karte startet bei der Grundform, bei der ます-Form oder bei einer zufälligen Form, z. B. 飲みました → て-Form.' },
      ],
    },
    {
      id: '2026-11-07-forum-satz', date: '7. November',
      items: [
        { t: 'Sätze aus dem Forum sammeln', d: 'Verlinkt jemand im Forum ein Wort, das du schon hast, mit einem neuen Satz? „＋ Satz zu meiner Vokabel“ speichert ihn als weiteren Beispielsatz.' },
      ],
    },
    {
      id: '2026-11-07-forum-ausdruck', date: '7. November',
      items: [
        { t: 'Ausdrücke aus dem Forum übernehmen', d: 'Hängt jemand im Forum einen Ausdruck an, den du nicht hast, steht darunter „＋ Als Ausdruck übernehmen“ – Satz, Deutsch und Gruppe sind schon ausgefüllt.' },
      ],
    },
    {
      id: '2026-11-07-sortieren', date: '7. November',
      items: [
        { t: 'Nach Niveau sortieren', d: 'Bei Vokabeln, Grammatik und Kanji sitzt am Ende der Filterzeile ein Pfeil-Knopf: Nach Lektion, Niveau N5 → N1 oder N1 → N5. Die Wahl merkt sich jedes Gerät.' },
      ],
    },
    {
      id: '2026-11-07-import-ausdruecke', date: '7. November',
      items: [
        { t: 'Wortliste: Sätze werden Ausdrücke', d: 'Sätze über der Tabelle einer Unterrichts-PDF (z. B. mit ☞ davor) schlägt „Vokabeln importieren“ jetzt als Ausdrücke vor – übersetzt und abgefragt wie Vokabeln.' },
        { t: 'Muster mit Lücken', d: 'Freie Stellen zum Einsetzen werden zu 〇〇, z. B. „〇〇で〇〇がいちばん …です。“ Mit dem Stift daneben kannst du den Satz vor dem Übernehmen ändern.' },
      ],
    },
    {
      id: '2026-11-07-einstufen-beide', date: '7. November',
      items: [
        { t: 'Einstufen „Beide“ korrigiert', d: 'Bei „Beide“ stand „Alles eingestuft“, obwohl Deutsch → Japanisch noch offen war. Jetzt kommt die Meldung erst, wenn wirklich beide Richtungen fertig sind.' },
      ],
    },
    {
      id: '2026-11-07-zum-artikel', date: '7. November',
      items: [
        { t: 'Zurück zum Artikel', d: 'Text bei NHK Easy markiert und übernommen? Oben erscheint „↩ Zurück zu NHK Easy“ und bringt dich an dieselbe Stelle im Artikel – am PC und auf dem Tablet.' },
        { t: 'Neue Erweiterung und Tablet-App', d: 'Dafür einmal neu holen: Einstellungen › „Aus dem Browser direkt in die App“ – Erweiterung neu entpacken bzw. die Android-App neu installieren.' },
      ],
    },
    {
      id: '2026-11-07-forum-offline', date: '7. November',
      items: [
        { t: 'Forum: Hinweis ohne Internet', d: 'Wer ohne Internet der Gruppe in der Gedankenwolke beitreten will, sieht jetzt „Verbinde …“ und kurz danach einen klaren Hinweis, statt dass nichts passiert.' },
      ],
    },
    {
      id: '2026-11-07-forum-bilder', date: '7. November',
      items: [
        { t: 'Forum: bis zu 4 Bilder', d: 'An einen Beitrag oder eine Antwort in der Gedankenwolke passen jetzt bis zu 4 Bilder – über „Bild“ (auch mehrere auf einmal) oder „Einfügen“.' },
      ],
    },
    {
      id: '2026-11-07-todos', date: '7. November',
      items: [
        { t: 'Heute-Liste nur noch mit festen To-dos', d: 'Startseite › 今日: „Wenn du magst“ ist weg. Über den Stift schaltest du Punkte an oder aus, legst beliebig viele eigene To-dos an und benennst sie um.' },
        { t: 'Lernstand-Karten umsortieren', d: 'Startseite: Mit ↑ und ↓ rechts neben Vokabel-, JLPT-, Genki- und Kanji-Lernstand schiebst du eine Karte nach oben oder unten – z. B. was du schon kannst nach unten.' },
      ],
    },
    {
      id: '2026-11-07-markieren', date: '7. November',
      items: [
        { t: 'Wort markieren, direkt speichern', d: 'Markier japanischen Text irgendwo in der App, z. B. ein Wort in einem Beispielsatz – darunter erscheinen „Vokabel speichern“ und „Sätze erkennen“.' },
        { t: 'Ganz ohne Browser-Erweiterung', d: 'Bei „Vokabel speichern“ ist der Satz schon als Beispiel drin. Kennst du das Wort schon, bringt dich „Öffnen“ zu deinem Eintrag.' },
      ],
    },
    {
      id: '2026-11-07-konjugieren-zahl', date: '7. November',
      items: [
        { t: 'Konjugieren: kleine Runden', d: 'Der Knopf „Runde starten“ unter Üben › Konjugieren zeigt jetzt nur, wie viele Wörter in dieser Runde drankommen (z. B. 20), statt alle deine Verben und Adjektive.' },
      ],
    },
    {
      id: '2026-11-07-ausdruck-markieren', date: '7. November',
      items: [
        { t: 'Ausdruck aus der Handschrift', d: 'Auf dem Schreibblatt einen Satzteil mit „Erkennen“ einkreisen und im Fenster „als neuer Ausdruck“ wählen: Er wird angelegt und auf dem Blatt verknüpft.' },
        { t: 'Auch bei den Buchaufgaben', d: 'In den Genki-Aufgaben gibt es jetzt „Neuer Ausdruck“; in der getippten Antwort Text markieren → darunter ＋ Vokabel, Grammatik oder Ausdruck.' },
      ],
    },
    {
      id: '2026-11-07-luecken', date: '7. November',
      items: [
        { t: 'Lückensätze schneller ausfüllen', d: 'Üben › Lückensätze: Partikel antippen reicht – sie kommt in die markierte Lücke, dann geht es von oben nach unten weiter.' },
        { t: 'Keine versteckten Hinweise mehr', d: 'Oben stehen jetzt immer alle Partikeln je einmal, egal wie oft eine gebraucht wird. Vorlesen geht erst, wenn der Satz geprüft ist.' },
      ],
    },
    {
      id: '2026-11-07-blaettern', date: '7. November',
      items: [
        { t: 'Durch Einträge blättern', d: 'Auf jeder Vokabel-, Kanji-, Grammatik- und Ausdruck-Seite führen oben rechts Pfeile zum vorherigen und nächsten Eintrag; „4 / 52“ zeigt, wo du in der Lektion bist.' },
        { t: 'Rechte Spalte auch bei Kanji', d: 'Die Spalte „Verwandtes“ lässt sich jetzt auch bei Kanji einklappen – so wie schon bei Vokabeln und Grammatik.' },
      ],
    },
    {
      id: '2026-11-06-feinschliff', date: '6. November',
      items: [
        { t: 'Aufgeräumt und besser lesbar', d: 'Viele kleine Korrekturen: Im Dunkelmodus sind die farbigen Knöpfe jetzt gut lesbar, und beim Seitenwechsel springt die Breite nicht mehr.' },
        { t: 'Gleiche Namen überall', d: 'Seiten heißen jetzt überall gleich, z. B. „Sätze zuordnen“ und „Übersetzen“. Bei Ausdrücken siehst du alle Gruppen auf einmal, ohne seitlich zu wischen.' },
        { t: 'Besser am Handy', d: 'Vokabel- und Grammatikseiten passen jetzt aufs Handy, das Suchfeld oben ist nutzbar, und hinter dem geöffneten Menü wird die Seite abgedunkelt.' },
      ],
    },
    {
      id: '2026-11-06-muster', date: '6. November',
      items: [
        { t: 'Wendungen aus dem Tagebuch merken', d: 'Im Tagebuch und beim Smalltalk Text markieren → „＋ Ausdruck“: Lesung und Übersetzung füllen sich selbst, der Ausdruck kommt in die Lernschlange.' },
        { t: 'Ausdruck mit austauschbarem Wort', d: 'Im Ausdruck-Formular unter „Wort austauschbar machen“: Die Karte fragt dann jedes Mal mit einem anderen Wort ab, z. B. 犬の世話 statt ペットの世話.' },
        { t: 'Verben mit Partikel abfragen', d: 'Einstellungen › Lernen: Wer mag, bekommt bei Deutsch → Japanisch „jemanden treffen → 人に会う“ statt nur „会う“. Standardmäßig aus.' },
      ],
    },
    {
      id: '2026-11-06-blatt-uebersicht', date: '6. November',
      items: [
        { t: 'Blätter auf einen Blick', d: 'Bei einer Unterrichtsstunde und im Tagebuch siehst du deine Blätter jetzt als große Vorschau. Antippen öffnet das Blatt groß zum Schreiben.' },
        { t: 'Hochkant oder quer', d: 'Jedes Blatt kann hochkant oder quer sein: beim Anlegen wählen, an der Vorschau umschalten oder im Blatt über „Papier“.' },
      ],
    },
    {
      id: '2026-11-06-lueckensaetze', date: '6. November',
      items: [
        { t: 'Lückensätze: Partikeln üben', d: 'Üben › Weitere Übungen › Lückensätze: In Sätzen aus deinen Vokabeln fehlen を, に, で und Co. Du ziehst sie aus der Wortbank in die Lücken.' },
        { t: 'は oder が?', d: 'Wo in den Lückensätzen beide gehen, wird die andere Partikel gelb statt rot – mit einer kurzen Erklärung, was sich an der Bedeutung ändert.' },
      ],
    },
    {
      id: '2026-11-06-mini-player', date: '6. November',
      items: [
        { t: 'Hören im kleinen Fenster', d: 'Im Hör-Fenster oben das Symbol neben ✕: Video oder Folge läuft klein weiter, lässt sich verschieben – und du kannst nebenbei z. B. eine Vokabel anlegen.' },
      ],
    },
    {
      id: '2026-11-06-ausdruecke-aktiv', date: '6. November',
      items: [
        { t: 'Ausdrücke in beide Richtungen', d: 'Ausdrücke werden jetzt wie Vokabeln auch von Deutsch nach Japanisch abgefragt – gut für Sätze, die du auswendig lernen willst.' },
        { t: 'Beispielsatz als Ausdruck übernehmen', d: 'Auf der Seite einer Vokabel steht bei jedem Beispielsatz „＋ Ausdruck“: Der Satz kommt fertig ausgefüllt ins Formular, du wählst nur noch die Gruppe.' },
      ],
    },
    {
      id: '2026-11-05-prognose', date: '5. November',
      items: [
        { t: 'Prognose für die nächsten 7 Tage', d: 'Auf der Startseite neben „morgen kommen … dazu“: Das kleine Balken-Symbol zeigt pro Tag, wie viele Karten neu fällig werden, und wie viele es insgesamt wären.' },
      ],
    },
    {
      id: '2026-11-02-neu-sticker', date: '2. November',
      items: [
        { t: 'Neu-Sticker', d: 'Beim Schreibblatt unter „Sticker“ › Süß: „Neu“ als Stern, Schild, 新-Stempel, Keimling, Sprechblase und „新しい文法“.' },
        { t: 'Pfeile', d: 'Bunte Pfeile nach rechts und links, auch als Kritzel unter „Normal“.' },
        { t: 'Weniger doppelt', d: 'Der Reiter „Kawaii“ ist weg, weil er „Süß“ zu ähnlich war. Sticker, die schon auf deinen Blättern kleben, bleiben.' },
      ],
    },
    {
      id: '2026-11-02-gleiche-bedeutung', date: '2. November',
      items: [
        { t: 'Gleiche Bedeutung', d: 'Neuer Reiter bei den Vokabeln: Wörter, die dasselbe heißen, z. B. 着る und はく für „anziehen“ oder 学生 und 生徒.' },
        { t: 'Bedeutet ähnlich', d: 'An jeder Vokabel stehen jetzt auch die Wörter mit gleicher Bedeutung.' },
      ],
    },
    {
      id: '2026-11-02-kann-ich-2-monate', date: '2. November',
      items: [
        { t: 'Eine Wiederholung mehr', d: 'Karten gelten jetzt erst ab 2 Monaten Abstand als „Kann ich“ statt ab 3 Wochen. Mit „Gut“ also nach 1, 3, 8, 19 und 47 Tagen. Was schon auf „Kann ich“ steht, bleibt dort.' },
        { t: 'Klare Anzeige beim Bewerten', d: 'Ist eine Karte mit dem Knopf fertig, steht darunter „kann ich ✓“ statt einer Zeitangabe.' },
      ],
    },
    {
      id: '2026-11-01-runde-kann-ich', date: '1. November',
      items: [
        { t: 'Kann ich gilt sofort', d: 'Stellst du beim Wiederholen über „Eintrag öffnen“ ein Wort auf „Kann ich“, kommt seine Karte danach nicht mehr dran. Die Runde geht mit der nächsten weiter.' },
      ],
    },
    {
      id: '2026-10-29-quellen-loeschen', date: '29. Oktober',
      items: [
        { t: 'Quellen bleiben gelöscht', d: 'Quellen, die du in den Einstellungen mit dem Mülleimer entfernst (z. B. KaniWani), kommen beim nächsten Start nicht mehr zurück.' },
      ],
    },
    {
      id: '2026-10-29-forum-marker', date: '29. Oktober',
      items: [
        { t: 'Textmarker in der Gruppe', d: 'Markier beim Schreiben in der Gruppe ein Stück Text – oben erscheinen vier Farben zum Hinterlegen und „Label“ für ein Fähnchen wie „Partikel“.' },
        { t: 'Emojis in der Gruppe', d: 'Der 😊-Knopf über dem Schreibfeld öffnet eine kleine Emoji-Auswahl; das Emoji landet dort, wo du gerade schreibst.' },
      ],
    },
    {
      id: '2026-10-28-import-spalten', date: '28. Oktober',
      items: [
        { t: 'Vokabel-Import mit Spaltennamen', d: 'Beim Importieren einer Wortliste steht jetzt über den Spalten, was Japanisch, Deutsch und Beispielsatz ist.' },
        { t: 'Quelle wird vorgeschlagen', d: 'Der Import merkt sich, welche Quelle du zuletzt gewählt hast, und schlägt sie beim nächsten Mal von selbst vor.' },
      ],
    },
    {
      id: '2026-10-28-kanji-striche', date: '28. Oktober',
      items: [
        { t: 'Strichzahl bei Kanji berichtigt', d: 'Wer ein neues Kanji per Tastatur eintippt (z. B. „aki“ für 秋), bekam manchmal eine falsche Strichzahl. Behoben – falsche Zahlen wurden von selbst korrigiert.' },
      ],
    },
    {
      id: '2026-10-28-satz-vorschlag', date: '28. Oktober',
      items: [
        { t: 'Satz gleich vorgeschlagen', d: 'Öffnest du die Gruppe aus „Sätze zuordnen“, steht der Satz schon zum Anhängen bereit – und der Link zum Artikel kommt mit in deinen Beitrag.' },
        { t: 'Aufgeräumtes Eingabefeld', d: 'In der Gruppe stehen die Knöpfe jetzt über dem Textfeld, „Teilen“ darunter – und zum Diktieren gibt es je einen Knopf für Deutsch und 日本語.' },
      ],
    },
    {
      id: '2026-10-28-einstufen', date: '28. Oktober',
      items: [
        { t: 'Einstufen aufgeräumt', d: 'Üben › Einstufen sieht jetzt aus wie die Karteikarten: Art, Richtung, Quelle, Lektion und Niveau in einer Zeile. Mit gewählter Lektion stufst du Lektion für Lektion ein.' },
      ],
    },
    {
      id: '2026-10-28-forum-satz', date: '28. Oktober',
      items: [
        { t: 'Sätze in der Gruppe teilen', d: 'Einen interessanten Satz gefunden? In „Sätze erkennen“ die Gruppe öffnen und auf „Satz anhängen“ tippen – dazu wählst du die Vokabeln, um die es dir geht.' },
      ],
    },
    {
      id: '2026-10-28-kanji-quiz', date: '28. Oktober',
      items: [
        { t: 'Kanji-Quiz wie die Karteikarten', d: 'Üben › Kanji-Quiz hat jetzt dieselbe Auswahl wie die Karteikarten: Quelle, Lektion, Niveau, Lernstand und dieselben Startknöpfe.' },
        { t: 'Frei üben statt 10 zufällige', d: 'Frei üben geht im Kanji-Quiz alle Kanji deiner Auswahl durch – Runde für Runde, so groß wie bei „pro Runde“ eingestellt.' },
      ],
    },
    {
      id: '2026-10-28-lernschlange', date: '28. Oktober',
      items: [
        { t: 'Überall „Lernschlange“', d: 'Was du gerade lernst, heißt jetzt in der ganzen App gleich – auch bei Kanji und beim Kanji-Schreiben (früher „Lernstapel“ oder „Übe ich“).' },
      ],
    },
    {
      id: '2026-10-28-karteikarten', date: '28. Oktober',
      items: [
        { t: 'Karteikarten aufgeräumt', d: 'Üben › Karteikarten: Unter der Auswahl wählst du jetzt auch den Lernstand (Ungeprüft, Lernschlange, Kann ich). Darunter stehen alle Startknöpfe in einer Reihe.' },
        { t: 'Lernschlange üben', d: 'Neben „Wiederholen“ übt ein Knopf alles aus deiner Auswahl, was gerade in der Lernschlange ist – auch wenn heute nichts fällig ist.' },
        { t: 'Frei üben ohne Grenze', d: 'Frei üben geht jetzt die ganze Auswahl durch statt höchstens 100 Karten – in Runden so groß wie bei „pro Runde“ eingestellt.' },
      ],
    },
    {
      id: '2026-10-28-forum-herzen', date: '28. Oktober',
      items: [
        { t: 'Herzen und @ in der Gruppe', d: 'Unter jedem Beitrag und jeder Antwort gibt es ein ♡ zum Liken. Mit „@“ (Knopf oder einfach tippen) erwähnst du jemanden – die Person sieht dann „@ dich“ am Beitrag.' },
        { t: 'Ungelesenes fällt auf', d: 'Themen mit neuen Antworten sind rötlich hinterlegt. „Besprochen“ setzen nur noch, wer das Thema schrieb oder die Gruppe gründete.' },
        { t: 'Karteikarte teilen', d: 'Öffnest du die Wolke mitten in den Karteikarten, kannst du die gerade gezeigte Karte samt Beispielsatz mit einem Tipp anhängen.' },
        { t: 'Anderen Beispielsatz wählen', d: 'Bei deinem eigenen Beitrag steht neben dem Beispielsatz einer angehängten Vokabel ein kleines Zahnrad – damit wählst du einen deiner anderen Sätze.' },
        { t: 'Neue Avatare', d: 'Acht neue Motive mit Japan-Thema, z. B. Laterne, Ramen, Kimono und Hanafuda (Wolke › ⋯ › Mein Avatar).' },
      ],
    },
    {
      id: '2026-10-28-grammatik-spalte', date: '28. Oktober',
      items: [
        { t: 'Grammatik: Schon selbst benutzt', d: 'Rechts auf jeder Grammatikseite stehen jetzt deine eigenen Sätze aus Tagebuch und Smalltalk, in denen du den Punkt benutzt hast – das passende Stück ist markiert.' },
        { t: 'Grammatik: rechte Spalte aufgeräumt', d: '„Gleiche Themen“ und „Vokabeln dieser Lektion“ sind weg. In welcher Unterrichtsstunde ein Punkt dran war, steht jetzt rechts unter „Im Unterricht behandelt“.' },
      ],
    },
    {
      id: '2026-10-28-selbst-einstufen', date: '28. Oktober',
      items: [
        { t: 'Im Kopf lösen reicht', d: 'Bei „Umformen üben“ und „Welche Form?“ musst du nichts schreiben: Tippe „Lösung zeigen“ und sag selbst „Hatte ich richtig“ – dann zählt es und kommt nicht noch einmal.' },
      ],
    },
    {
      id: '2026-10-28-strichfolge', date: '28. Oktober',
      items: [
        { t: 'Strichfolge laden klappt wieder', d: 'Bei manchen Kanji (z. B. 冬) schlug „Strichfolge laden“ fehl, weil der Download-Dienst streikte. Nun lädt die App aus einer festen Version und notfalls direkt von GitHub.' },
        { t: 'Kanji-Markierungen mit mehr Platz', d: 'Unter Kanji nutzen die Markierungen jetzt die ganze Breite. Die Farberklärung (Lernstapel, kann ich …) steht rechts neben der ersten Lektions-Überschrift.' },
      ],
    },
    {
      id: '2026-10-28-startseite-zurueck', date: '28. Oktober',
      items: [
        { t: 'Startseite wie vorher', d: 'Die Startseite sieht wieder aus wie bis heute Morgen: einzelne Lernstand-Karten, Schnellaktionen und die Liste 今日 mit „Wenn du magst“.' },
      ],
    },
    {
      id: '2026-10-28-startseite-3', date: '28. Oktober',
      items: [
        { t: 'Stempelkarte sanfter', d: 'Die Karte 今日のスタンプ ist jetzt zart rosa wie die NHK-Kachel. Der rote 済-Stempel bleibt.' },
        { t: 'Unterricht und Zuletzt getrennt', d: 'Unten auf der Startseite stehen „Letzte Unterrichtsstunden“ und „Zuletzt gespeichert“ wieder als eigene Karten nebeneinander.' },
      ],
    },
    {
      id: '2026-10-28-kanji-lesung-2', date: '28. Oktober',
      items: [
        { t: 'Gleiche Lesung nach あいうえお', d: 'Unter Kanji › „同音 Gleiche Lesung“ stehen die Lesungen jetzt nach あいうえお, Kun (Hiragana) immer vor On (Katakana). Das Auswahlfeld holt Neues nach oben.' },
      ],
    },
    {
      id: '2026-10-28-startseite-2', date: '28. Oktober',
      items: [
        { t: 'Startseite: Sammlung wieder da', d: 'Die bunten Karten „Deine Sammlung“ stehen wieder auf der Startseite, direkt unter NHK Easy und Co.' },
        { t: 'Stempelkarte in Rot', d: 'Deine Tagesziele (今日のスタンプ) stehen jetzt auf einer kräftig roten Karte und brauchen etwas weniger Platz.' },
      ],
    },
    {
      id: '2026-10-28-startseite', date: '28. Oktober',
      items: [
        { t: 'Ruhigere Startseite', d: 'Dein Lernstand steht jetzt in einer Karte „Mein Lernstand“. Ein Tipp auf Vokabeln, Kanji oder Genki klappt die Zahlen und Knöpfe auf.' },
        { t: 'Tagesziele als Stempelkarte', d: 'Unter 今日のスタンプ bekommt jedes geschaffte Tagesziel einen roten 済-Stempel. Mit dem Stift daneben stellst du deine Ziele ein.' },
        { t: 'Mehr nach Wunsch', d: 'Schnellaktionen und „Deine Sammlung“ holst du unten über „Startseite anpassen“ zurück.' },
        { t: 'Gleichklang bei den Vokabeln', d: 'Gleichklang steht nicht mehr im Menü links, sondern als Reiter bei den Vokabeln neben „Dateien“.' },
      ],
    },
    {
      id: '2026-10-28-diktieren-2', date: '28. Oktober',
      items: [
        { t: 'Diktieren beim Übersetzen bleibt an', d: 'Beim Übersetzen und Grammatik-Auffrischen hört das Mikrofon wie im Tagebuch weiter zu, auch wenn du kurz überlegst – bis du „Fertig“ tippst.' },
      ],
    },
    {
      id: '2026-10-28-kanji-lesung', date: '28. Oktober',
      items: [
        { t: 'Kanji mit gleicher Lesung', d: 'Unter Kanji › „同音 Gleiche Lesung“ siehst du, welche Kanji gleich gelesen werden – etwa alle mit チ oder セイ. Ein Tipp auf eine Lesung am Kanji führt auch dorthin.' },
      ],
    },
    {
      id: '2026-10-28-bibliothek-3', date: '28. Oktober',
      items: [
        { t: 'Bibliothek aufgeräumt', d: 'Neue Notizbücher und Ordner legst du über „＋ Neu“ in ihrer Reihe an. Filter, Sortieren und „Auswählen“ stehen jetzt gesammelt bei „Dateien“.' },
      ],
    },
    {
      id: '2026-10-28-bibliothek-2', date: '28. Oktober',
      items: [
        { t: 'Notizbücher und Ordner nebeneinander', d: 'In der Bibliothek stehen „Meine Notizbücher“ und „Ordner“ jetzt in einer Reihe. Sind es mehr, wischst oder scrollst du in jedem Bereich zur Seite.' },
      ],
    },
    {
      id: '2026-10-28-grammatik', date: '28. Oktober',
      items: [
        { t: 'Grammatik auffrischen', d: 'Einmal pro Woche steht auf der Startseite „文 Grammatik 5“: fünf Sätze zu Grammatik, die du auf „kann ich“ gesetzt hast. Dein „kann ich“ bleibt dabei, wie es ist.' },
      ],
    },
    {
      id: '2026-10-28-aufgeraeumt', date: '28. Oktober',
      items: [
        { t: 'Üben: aufgeräumt', d: 'Oben stehen die Übungen, die man oft braucht. Übersetzen und Kanji-Quiz findest du unter „Weitere Übungen“, Zahlen und Zähler über „Ausdrücke“.' },
        { t: 'Gleiche Wörter für den Lernstand', d: 'Bei Vokabeln heißt der Filter jetzt wie auf den Karten „Ungeprüft“, bei Ausdrücken „Lernschlange“. So passt überall zusammen, was du siehst.' },
        { t: 'Vokabeln: weniger Knöpfe oben', d: '„Wortliste importieren“ und „Sätze zuordnen“ stecken jetzt hinter „⋯“ rechts neben „＋ Vokabel“.' },
        { t: 'Ruhigere Kanji-Seite und Einstellungen', d: 'Die Kanji-Markierungen erscheinen erst, wenn du eine vergibst. In den Einstellungen sind die Kanji-Feinheiten unter „Lernen“ eingeklappt.' },
      ],
    },
    {
      id: '2026-10-28-bibliothek', date: '28. Oktober',
      items: [
        { t: 'Bibliothek sortieren', d: 'In der Bibliothek steht ganz rechts neben den Filtern eine neue Auswahl: Dateien nach Datum, Quelle, Lektion oder Name ordnen. Das Gerät merkt sich deine Wahl.' },
        { t: 'Eigene Ordner', d: 'Bibliothek › „＋ Neuer Ordner“. Zieh Dateien auf einen Ordner oder nimm „Auswählen“ › „In Ordner“. Beim Filtern findest du auch Dateien aus Ordnern.' },
      ],
    },
    {
      id: '2026-10-28-verwandt', date: '28. Oktober',
      items: [
        { t: 'Vokabeln: rechte Spalte aufgeräumt', d: 'Bei einem Wort steht rechts nicht mehr die Grammatik derselben Lektion. Wörter mit gleichem Kanji (z. B. 並ぶ und 並べる) bleiben dort zum Vergleichen.' },
      ],
    },
    {
      id: '2026-10-28-diktieren', date: '28. Oktober',
      items: [
        { t: 'In der Gruppe diktieren', d: 'Im Schreibfeld der Gruppe gibt es jetzt „Diktieren“: sprechen statt tippen, auf Deutsch oder Japanisch (DE / 日本語 daneben). Es hört zu, bis du „Fertig“ tippst.' },
        { t: 'Vokabel-Antwort sprechen', d: 'Bei den Karteikarten Deutsch → Japanisch steht neben „Prüfen“ ein Mikrofon: Wort auf Japanisch sagen, dann prüfen. Das Antwortfeld schaltest du unter der Karte ein.' },
      ],
    },
    {
      id: '2026-10-27-gruppe', date: '27. Oktober',
      items: [
        { t: 'Die Gruppe bleibt', d: 'Manche Geräte vergaßen die Gruppe und zeigten so auch keinen roten Punkt bei Antworten. Jetzt tritt die App von selbst wieder bei.' },
      ],
    },
    {
      id: '2026-10-27-vorlesen', date: '27. Oktober',
      items: [
        { t: 'Vorlesen mit der richtigen Lesung', d: 'Der Lautsprecher-Knopf liest Wörter und Sätze jetzt so vor, wie die Lesung im Eintrag steht – 開く klingt also „aku“ und nicht mehr „hiraku“.' },
      ],
    },
    {
      id: '2026-10-27-import', date: '27. Oktober',
      items: [
        { t: 'Wortlisten einfacher importieren', d: 'Vokabeln › „Importieren“: PDF aus dem Unterricht wählen, schon siehst du die Wörter. Wort, Lesung und Deutsch änderst du direkt oder schreibst Wörter dazu.' },
        { t: 'Gleich in die Lernschlange', d: 'Importierte Wörter kommen jetzt von selbst in die Lernschlange. Wer sie lieber erst einstufen will, stellt das unten vor dem Übernehmen um.' },
      ],
    },
    {
      id: '2026-10-26-auswahl-2', date: '26. Oktober',
      items: [
        { t: 'Zettel samt Schrift verschieben', d: 'Kreise mit „Auswahl“ einen Zettel oder Sticker ganz ein: Schrift und Sticker werden zusammen verschoben, vergrößert oder gelöscht.' },
      ],
    },
    {
      id: '2026-10-26-auswahl', date: '26. Oktober',
      items: [
        { t: 'Schrift auf Zetteln auswählen', d: 'Mit „Auswahl“ kreist du Schrift jetzt auch dann ein, wenn sie auf einem Zettel oder Sticker steht. Den Sticker selbst tippst du kurz an und ziehst ihn dann.' },
      ],
    },
    {
      id: '2026-10-26-unterricht-notizbuch', date: '26. Oktober',
      items: [
        { t: 'Notizbücher in deinen Farben', d: 'Buch und Reiter passen jetzt farblich zusammen und lassen sich einzeln umfärben. Wer lieber normale Seiten statt Buch mag, stellt das pro Notizbuch um.' },
        { t: 'Kanji beim Markieren verknüpfen', d: 'In der Mitschrift markierst du ein Kanji und verknüpfst es direkt – auch eins, das du noch nicht hast. Es landet bei den Kanji der Stunde.' },
        { t: 'Nur Markierungen radieren', d: 'Der Radierer hat einen Modus „nur Markierungen“: Er nimmt Markierungen und Verknüpfungen weg, deine Schrift bleibt stehen.' },
        { t: 'Leiste nicht mehr im Weg', d: 'Markierst du mit Stift oder Finger, erscheint die kleine Leiste der App unter dem Text, damit sie nicht über dem Menü des Tablets liegt.' },
        { t: 'Hausaufgaben schneller öffnen', d: 'Ein Tipp auf die ganze Zeile öffnet die Hausaufgabe. Die Stunden-Seite ist aufgeräumter.' },
      ],
    },
    {
      id: '2026-10-26-forum-plus', date: '26. Oktober',
      items: [
        { t: 'Suchen in der Gruppe', d: 'Über der Themenliste der Gedankenwolke gibt es ein Suchfeld – es findet Text, Namen und angehängte Wörter, auch in besprochenen Themen.' },
        { t: 'Kanji rechts daneben', d: 'Angehängte Kanji stehen groß rechts neben dem Beitrag, mit Bedeutung und Lesungen. Fehlt dir eins, holst du es mit „Als Kanji übernehmen“ zu dir.' },
        { t: 'Screenshots einfügen', d: 'Beim Schreiben in der Gruppe holst du ein Bild aus der Zwischenablage mit „Einfügen“ – am PC geht auch Strg+V.' },
        { t: 'Dein Avatar', d: 'Über „⋯ › Mein Avatar“ wählst du ein niedliches Motiv mit Farbe oder ein Kanji als Namensstempel – er steht neben deinem Namen.' },
      ],
    },
    {
      id: '2026-10-26-forum-kaestchen', date: '26. Oktober',
      items: [
        { t: 'Gruppe übersichtlicher', d: 'Die Gedankenwolke ist größer: Jeder Beitrag steht in einem eigenen Kästchen wie im Tagebuch, oben wählst du, welche Themen du sehen willst.' },
        { t: 'Eintrag gleich mitschicken', d: 'Öffnest du die Wolke auf einer Grammatik, Vokabel, einem Ausdruck oder Kanji, hängst du ihn mit einem Tipp an. Vokabeln sehen alle mit Deutsch und Beispielsatz.' },
      ],
    },
    {
      id: '2026-10-25-gruppe', date: '25. Oktober',
      items: [
        { t: 'Gedankenwolke für eure Gruppe', d: 'Die Wolke oben rechts sammelt, worüber ihr reden wollt und was ihr euch zeigen möchtet. Nur dieser Bereich wird geteilt. Den Code gibt dir, wer die Gruppe gründet.' },
      ],
    },
    {
      id: '2026-10-25-genki-duolingo', date: '25. Oktober',
      items: [
        { t: 'Genki nach Duolingo ohne Dopplungen', d: 'Wer erst Duolingo hatte und dann Genki freischaltet, bekommt gleiche Wörter nur einmal – der Lernstand zieht mit auf die Genki-Karte.' },
      ],
    },
    {
      id: '2026-10-25-schreibfeld-glatt', date: '25. Oktober',
      items: [
        { t: 'Schöner schreiben im Antwortfeld', d: 'Das kleine Schreibfeld unter den Karteikarten und bei den Übungen zeichnet jetzt so glatt wie das Schreibblatt – runde Striche, und fester Druck macht sie dicker.' },
      ],
    },
    {
      id: '2026-10-25-karten-hilfe', date: '25. Oktober',
      items: [
        { t: 'Hilfe zu den Karteikarten', d: 'Das „?“ oben erklärt jetzt die Karteikarten – zuerst das Schreibfeld: Tippe unter der Karte den Stift an, schreib das Wort selbst, und die App prüft jedes Zeichen.' },
      ],
    },
    {
      id: '2026-10-25-hallo', date: '25. Oktober',
      items: [
        { t: 'Ein ehrliches Wort zu den Inhalten', d: 'Wozu die App da ist und dass viele Inhalte mit KI erstellt wurden: nachzulesen unter Einstellungen › Über › „Über diese App“.' },
        { t: 'Tutorial beginnt mit der Sicherung', d: 'Wer die App neu öffnet, wird zuerst gefragt, ob die Sicherung gleich eingerichtet werden soll oder ob man sich erst mal nur umschaut.' },
      ],
    },
    {
      id: '2026-10-25-import-dubletten', date: '25. Oktober',
      items: [
        { t: 'Import: vielleicht schon vorhanden', d: 'Steht ein Wort in der Liste nur in Kana (きらい) und gibt es schon 嫌い, fragt die Vorschau: dasselbe Wort oder neu anlegen?' },
      ],
    },
    {
      id: '2026-10-25-pdf-liste', date: '25. Oktober',
      items: [
        { t: 'Vokabellisten aus dem Unterricht (PDF)', d: 'Der Vokabel-Import liest Listen mit Furigana und Beispielsätzen jetzt richtig. Fehlt das Deutsch, ergänzt die App es; bekannte Wörter bekommen den Satz dazu.' },
      ],
    },
    {
      id: '2026-10-25-zaehler-2', date: '25. Oktober',
      items: [
        { t: 'Zähler üben und abhaken', d: 'In jedem aufgeklappten Zähler (Ausdrücke › Zähler) übt „Üben“ alle Zahlen der Tabelle. Mit „Kann ich“ kommt der Zähler zum Auffrischen alle 14 Tage.' },
      ],
    },
    {
      id: '2026-10-25-filter', date: '25. Oktober',
      items: [
        { t: 'Schlankere Filter', d: 'Bei Grammatik, Vokabeln und Kanji stehen Suche und Filter in einer Zeile. „Gemerkt“ ist jetzt der Stern – antippen zeigt nur deine gemerkten Einträge.' },
      ],
    },
    {
      id: '2026-10-25-reihen', date: '25. Oktober',
      items: [
        { t: 'Startseite auf jedem Gerät ordentlich', d: 'Auf Tablet und MacBook bleiben die Kacheln der Startseite nebeneinander und werden etwas kleiner, statt einzeln umzubrechen. Nur am Handy stehen sie untereinander.' },
      ],
    },
    {
      id: '2026-10-25-zaehler', date: '25. Oktober',
      items: [
        { t: 'Zähler zum Aufklappen', d: 'Unter Ausdrücke › Zähler hat jeder Zähler (Dinge, runde Dinge, Menschen, Nächte …) eine Tabelle von 1 bis 10. Rot = unregelmäßig, Antippen liest vor.' },
      ],
    },
    {
      id: '2026-10-25-spalte', date: '25. Oktober',
      items: [
        { t: 'Rechte Spalte einklappen', d: 'Bei Grammatik, Vokabeln und Ausdrücken schiebt „Einklappen“ oben rechts die verwandten Einträge weg – die Seite wird breiter. „Verwandtes“ holt sie zurück.' },
      ],
    },
    {
      id: '2026-10-25-stifte', date: '25. Oktober',
      items: [
        { t: 'Meine Stifte', d: 'Im Schreibblatt legst du eigene Stifte an: Tippe einen Stift zweimal an und stell Art, Dicke, Deckkraft und Farbe genau ein. „Neu“ legt einen weiteren an.' },
        { t: 'Pinsel und Feder', d: 'Zwei neue Stiftarten: Der Pinsel wird bei Druck breit, die Feder schreibt schräg wie eine Kalligrafie-Feder.' },
        { t: 'Standard-Stift', d: 'Mach im Stift-Fenster einen Stift zum Standard (★) – mit ihm startet dann jedes Blatt.' },
      ],
    },
    {
      id: '2026-10-25', date: '25. Oktober',
      items: [
        { t: 'Kacheln „Heute lesen und hören“ wählen', d: 'Unter „Startseite anpassen“ (ganz unten) nimmst du NHK Easy, WaniKani oder Listening mit ✕ weg oder holst Shun und die Genki-Trainer dazu.' },
      ],
    },
    {
      id: '2026-10-24-2', date: '24. Oktober',
      items: [
        { t: 'Diktieren mit Zeit zum Überlegen', d: 'Im Tagebuch und beim Smalltalk (Getippt › Diktieren) hört die App jetzt weiter zu, auch wenn du kurz nachdenkst – bis du auf „Fertig“ tippst.' },
      ],
    },
    {
      id: '2026-10-24', date: '24. Oktober',
      items: [
        { t: 'Zeitangaben mit Zahlen', d: 'Neuer Grammatikeintrag: wann man „drei Tage“, „dreimal pro Woche“ oder „das dritte Mal“ sagt – mit Tabelle und der Übung „Welche Form?“.' },
        { t: 'Auffrischen', d: 'Alle 14 Tage erscheint auf der Startseite der Knopf „Auffrischen“: 10 Karten zu Zahlen, Uhrzeit und Zählwörtern, damit nichts verblasst.' },
        { t: 'Kein Verraten mehr', d: 'Auf Deutsch → Japanisch-Karten steht das gesuchte Wort nicht mehr in der deutschen Bedeutung, es wird zu 〜.' },
        { t: 'Bessere Aussprache', d: 'Vorlesen nimmt die natürlichste japanische Stimme deines Geräts. Eine andere wählst du unter Einstellungen › Persönlich › Stimme.' },
        { t: 'Antwort schreiben in Übungen', d: 'Bei Umformen, „Welche Form?“ und Übersetzen schreibst du die Antwort wie bei den Karteikarten mit dem Stift oder tippst sie.' },
      ],
    },
    {
      id: '2026-10-23', date: '23. Oktober',
      items: [
        { t: 'Übersetzen per Stimme', d: 'Unter Üben › Übersetzen gibt es „Diktieren“: Antwort einfach einsprechen statt schreiben.' },
        { t: 'Furigana bei Beispielsätzen', d: 'Automatisch geholte Beispielsätze zeigen jetzt die Lesung über den Kanji – auch die schon gespeicherten.' },
      ],
    },
    {
      id: '2026-10-22', date: '22. Oktober',
      items: [
        { t: 'Eigene Tagesziele', d: 'In der Karte „今日 · Heute“ auf der Startseite den Stift antippen: Ziele an- und ausschalten, Zahlen ändern, eigene Punkte ergänzen.' },
        { t: 'Verben mit Partikel und Gruppe', d: 'Jedes Verb zeigt seine Partikel (z. B. ベッドで寝る), einen Beispielsatz und ob es ein う-, る- oder unregelmäßiges Verb ist.' },
        { t: 'Mehr Formen beim Konjugieren', d: 'Unter Üben › Konjugieren jetzt auch ません/ませんでした und Adjektive in kurzer und höflicher Form.' },
        { t: 'Diktieren im Tagebuch', d: 'Im Tagebuch und beim Smalltalk kannst du unter „Getippt“ Japanisch einsprechen.' },
        { t: 'Pakete aufgeräumt', d: 'Alles, was Inhalte bringt (JLPT, WaniKani, Wörterbuch, Teilen), steht jetzt unter „Pakete“ – das Würfel-Symbol unten links.' },
      ],
    },
  ];
})(window.App);
