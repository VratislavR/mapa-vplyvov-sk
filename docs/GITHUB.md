# Aktualizácia mapy na GitHube

Mapa sa zverejňuje priamo z vetvy `main` na https://vratislavr.github.io/mapa-vplyvov-sk/.

## 1. Nahratie novej verzie z počítača

1. Rozbaľte obsah ZIP-u do svojho priečinka s repozitárom a potvrďte prepísanie súborov.
2. V tom priečinku spustite:

```bat
git pull
git add -A
git commit -m "Nova verzia mapy"
git push
```

3. O minútu až dve obnovte mapu pomocou **Ctrl + F5**.

Prihlásenie sa robí raz príkazom `gh auth login`.

## 2. Texty na skopírovanie

**Description** (na stránke repozitára cez ozubené koliesko pri About):

```text
Interaktívna mapa Slovenska na určenie vonkajších vplyvov podľa STN 33 2000-5-51: GPS, protokol v PDF, elektrická sieť a ceny bývania.
```

**Website:**

```text
https://vratislavr.github.io/mapa-vplyvov-sk/
```

**Topics:**

```text
slovakia elektrotechnika vonkajsie-vplyvy revizie interactive-map leaflet github-pages pvgis solar pdf
```

**Prvé vydanie** (Releases → Create a new release, značka `v0.1.0`), názov:

```text
v0.1.0 – prvá skúšobná verzia
```

Opis vydania:

```text
Prvá verejná verzia mapy vonkajších vplyvov pre Slovensko.

- teplotné extrémy, vietor, slnečné žiarenie a búrkové dni pre 79 okresov
- kvalita ovzdušia na 51 staniciach a odhad solárnej výroby
- zameranie polohy cez GPS
- sprievodca určením vplyvov AA až CB
- najkratšia lehota revízie podľa určených tried
- export protokolu do PDF
- elektrizačná sústava, cezhraničné toky a ceny bývania po krajoch

Skúšobná verzia. Triedy a lehoty overte v platných normách.
```

**Oznámenie pre kolegov alebo na sociálnu sieť:**

```text
Pripravil som interaktívnu mapu Slovenska na určovanie vonkajších vplyvov podľa STN 33 2000-5-51. Zameria polohu, prevedie vás jednotlivými vplyvmi, ukáže najkratšiu lehotu revízie a vytvorí protokol v PDF. Funguje v prehliadači na mobile aj počítači, bez inštalácie.

Ide o skúšobnú verziu, preto privítam pripomienky najmä k triedam a lehotám.

https://vratislavr.github.io/mapa-vplyvov-sk/
```

## Pred zverejnením

- Overte práva na prepočítané mapy SHMÚ a hranice okresov, pozri [ZDROJE.md](ZDROJE.md).
- Do repozitára nevkladajte vyplnené protokoly. Obsahujú mená a polohu a repozitár je verejný.
