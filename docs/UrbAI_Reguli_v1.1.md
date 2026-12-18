# UrbAI — Registrul regulilor de proiectare
Versiunea 1.1 · 19 decembrie 2026 · Reper vizual A.01–A.08, revizia 5

Standard de lucru convenit pentru iterațiile de proiectare. Cerințele de mai jos se verifică pe fiecare variantă. Prezența unei reguli în registru nu certifică implementarea în aplicație, validarea tehnică sau conformitatea legală.

## Reguli constructive și coordonare

- **R001 · Anvelopă.** Urmărește conturul volumului încălzit. Păstrează continuitatea termosistemului la colțuri convexe și concave, retrageri, pridvoare, stâlpi și muchii de planșeu. Controlează racordurile la soclu, tâmplărie și acoperiș. Semnalează golurile sau suprapunerile nejustificate.
- **R002 · Intersecții.** Rezolvă întâi miezurile pereților în L, T și cruce. În același volum încălzit, pereții se racordează direct, fără termoizolație exterioară prinsă între ei. Respectă rosturile și separările specificate prin proiect. Elimină contururile duble și hașurile suprapuse.
- **R003 · Structură.** Coordonează zidăriile, stâlpii, grinzile, centurile, buiandrugii și planșeele. Verifică să nu se suprapună cu golurile. Marchează explicit elementele propuse care așteaptă confirmarea structuristului.
- **R004 · Șpaleți.** Verifică întoarcerea izolației, racordul la toc, glaful, pragul și buiandrugul în funcție de detaliul de montaj.
- **R005 · Tâmplărie.** Stabilește poziția în grosimea peretelui. Corelează indicativul, lățimea, înălțimea, parapetul și deschiderea cu tabelul, planul, secțiunile și fațadele.
- **R006 · Funcționare.** Verifică sensurile și razele de deschidere, coliziunile între canaturi sau cu mobilierul, accesul în încăperi și circulațiile libere.
- **R007 · Continuitate verticală.** Suprapune nivelurile în același sistem de axe. Urmărește reazemele până la fundații. Orice decalaj sau transfer trebuie explicat și verificat. Coordonează golurile, ghenele și traseele verticale de instalații.
- **R008 · Cote.** Derivă cotele din geometrie. Verifică închiderea fiecărui lanț față de total. Actualizează cotele, suprafețele, tabelele și toate vederile afectate după orice modificare.
- **R009 · Pereți.** Definește pe tipuri miezul, straturile, materialele, finisajele, grosimile, înălțimile și rolul structural confirmat sau încă nedeterminat. Evită deformarea grosimilor prin scalarea unei referințe.
- **R010 · Scară.** Desenează toate nivelurile deservite, plecarea și sosirea, rampele, podestele, treptele numerotate, sensul, balustradele și golul. Verifică suma contratreptelor, gabaritul liber și concordanța dintre plan și secțiune.
- **R011 · Secțiuni.** Respectă traseul și sensul marcate. Diferențiază elementele secționate de proiecții. Închide contururile la fiecare racord. Elimină pereții suspendați, liniile reziduale și decroșurile fără justificare geometrică.
- **R012 · Infrastructură.** Arată în secțiuni relația dintre teren, fundație, elevație, soclu, hidroizolație, termoizolație și pardoseala pe sol. Marchează ipotezele. Forma și cotele de fundare necesită date geotehnice și proiect de structură.
- **R013 · Acoperiș.** Reprezintă alcătuirea și reazemele sistemului ales. Pentru șarpantă, arată după caz căpriorii, panele, popii, contrafișele, cosoroaba, coama, streașina și evacuarea apelor. Corelează pantele și înălțimile în toate vederile.
- **R014 · Clădire unitară.** Generează toate nivelurile împreună. Coordonează conturul, golurile, fațadele, secțiunile și acoperișul. Păstrează intenția randării și semnalează diferențele sau informațiile deduse.

## Reprezentare și livrare

- **R015 · Grafică.** Folosește axe numerice și alfabetice, repere de secțiune, nord, cote de nivel, hașuri pe materiale, grosimi diferențiate și straturi CAD distincte. Include mobilier și obiecte sanitare la scară.
- **R016 · Lizibilitate.** Include cote interioare și exterioare, goluri, plinuri, interaxe, cote generale și parapete. Controlează coliziunile textelor, reperelor și cotelor la scara de tipărire și la mărire.
- **R017 · Suprafețe.** Numerotează încăperile, indică destinația, aria și finisajul. Calculează ariile din contururi. Separă suprafețele interioare de conturul brut, goluri și spații exterioare. Explică ipotezele de calcul.
- **R018 · Control.** Verifică separat geometria, funcționarea, reprezentarea și fișierul CAD. Marchează limitele studiului. Nu prezenta o variantă drept DTAC sau PTh finalizat exclusiv pe baza auditului automat.
- **R019 · Preferința utilizatorului.** Implicit livrează numai preview interactiv, fără cartuș sau fișiere suplimentare, dacă nu se cer. Păstrează navigarea între planșe, zoomul, deplasarea, straturile și accesul rapid la detalii. Schimbarea nivelului păstrează încadrarea pentru comparație.
- **R020 · Integrare UrbAI.** Preview-ul țintă aparține paginii Planuri DXF din aplicația existentă. Dacă se solicită exporturi, folosește aceeași geometrie pentru preview și export, cote native și unități declarate.

## Randări și controlul versiunilor

- **R021 · Fotorealism.** Pentru prezentare folosește imagini cu aspect fotografic. Verifică la mărire textura tencuielii, rosturile, muchiile, reflexiile și transparența geamurilor, umbrele de contact și variațiile naturale ale vegetației. Respinge materialele plate, vegetația poligonală, repetițiile evidente și detaliile deformate. Păstrează vizualizarea geometrică pentru controlul modelului.
- **R022 · Fidelitate.** Pornește de la vederile modelului. Compară fiecare perspectivă cu fațadele și planurile. Verifică nivelurile, proporțiile, axele golurilor, parapetele, copertinele, balustradele, accesul, aticul și suprastructurile. Refă imaginile cu abateri de proiect. Nu deduce cote din imagini AI.
- **R023 · Lumină și context.** Păstrează verticalele drepte, perspectiva credibilă, o scară realistă și lumina coerentă în fiecare cadru. Nu masca accesele sau defectele cu vegetație. Identifică amenajările și vecinătățile ipotetice. Confirmă orientarea solară numai cu date de amplasament.
- **R024 · Revizii.** Leagă fiecare randare de configurația sursă. La schimbarea geometriei, finisajelor sau terenului, marchează cadrele afectate ca referințe vechi până la regenerare și reverificare. Nu prezenta o imagine veche drept rezultatul curent.
- **R025 · Prezentare.** Include minimum două perspective complementare ale aceluiași proiect. Compară materialele, culorile și detaliile între vederi. Prezintă separat modelul navigabil, randările și planșele tehnice. Păstrează vizibil stadiul verificărilor manuale.
- **R026 · Parametri.** Centralizează dimensiunile, nivelurile, pereții, termosistemul și golurile. Propagă editările la toate vederile și exporturile dependente. Recalculează treptele și cotele după modificarea înălțimii. Indică explicit parametrii încă needitabili.

## Exemplul curent, fără generalizare la alte proiecte

Casă P+1 de 13 × 10 m, țintă 130 m² construiți pe nivel. În desen, conturul brut al parterului include pridvorul. Acces sud, pridvor cu trei arcade, acces de serviciu vest. Trei dormitoare, două băi și dressing la etaj. Reperul R5 are parter, etaj, patru fațade și două secțiuni, inclusiv prin scară. Grosimea izolației de 10 cm, etajul la +3,24 m, panta de 35%, fundațiile și șarpanta sunt alegeri ale studiului. Nu le reutiliza automat ca prescripții.

## Actualizare

Păstrează identificatorii. Următoarea regulă nouă este R027. La o corecție, actualizează regula existentă și notează motivul, domeniul și verificarea necesară. Distinge preferințele de proiect, cerințele generale și ipotezele tehnice. Consemnează implementarea și testele doar când sunt confirmate.
