# Nahratie na GitHub

Potrebujete účet na [github.com](https://github.com) a program [GitHub Desktop](https://desktop.github.com). Príkazový riadok netreba.

## 1. Nahratie projektu

1. Rozbaľte `mapa-vplyvov-sk.zip` napríklad do priečinka Dokumenty.
2. Otvorte GitHub Desktop a prihláste sa.
3. Zvoľte **File → Add local repository** a vyberte priečinok `mapa-vplyvov-sk`, v ktorom je súbor `index.html`.
4. Kliknite na **Publish repository**.
5. Názov nechajte `mapa-vplyvov-sk`, do poľa **Description** vložte popis z časti 5.
6. Zrušte zaškrtnutie **Keep this code private**. Pri bezplatnom účte funguje GitHub Pages len s verejným repozitárom.
7. Potvrďte **Publish repository**.

## 2. Zapnutie stránky

1. Na GitHube otvorte repozitár a v ňom **Settings → Pages**.
2. V časti **Build and deployment → Source** vyberte **GitHub Actions**.
3. Otvorte **Actions → Test a nasadenie → Run workflow** a potvrďte.
4. Keď sa pri behu objaví zelená značka, mapa je na `https://VASE_MENO.github.io/mapa-vplyvov-sk/`.

Prvý automatický beh môže skončiť červenou značkou, lebo prebehol skôr, než ste zapli Pages. Beh z kroku 3 to napraví.

## 3. Doplnenie údajov PVGIS

1. Otvorte **Actions → Údaje PVGIS → Run workflow**.
2. Po úspešnom behu sa mapa sama zverejní znova.

Ak beh skončí správou „PVGIS má odstávku“, zopakujte ho neskôr. Zvyšok mapy funguje aj bez týchto údajov.

## 4. Neskoršie zmeny

1. Upravte súbor v priečinku projektu, napríklad `data/rucne.csv`.
2. V GitHub Desktop kliknite na **Fetch origin**, prípadne **Pull origin**. Stiahnu sa údaje, ktoré doplnil GitHub.
3. Do poľa **Summary** napíšte, čo ste zmenili, a kliknite na **Commit to main**.
4. Kliknite na **Push origin**. Mapa sa zverejní automaticky.

## 5. Texty na skopírovanie

**Description** (na stránke repozitára cez ozubené koliesko pri About):

```text
Interaktívna mapa Slovenska na určenie vonkajších vplyvov podľa STN 33 2000-5-51: GPS poloha, lehota revízie a protokol v PDF.
```

**Website:**

```text
https://VASE_MENO.github.io/mapa-vplyvov-sk/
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

- búrkové dni, vietor a teplota pre 79 okresov
- zameranie polohy cez GPS
- sprievodca určením vplyvov AA až CB
- najkratšia lehota revízie podľa určených tried
- export protokolu do PDF

Skúšobná verzia. Triedy a lehoty overte v platných normách.
```

**Oznámenie pre kolegov alebo na sociálnu sieť:**

```text
Pripravil som interaktívnu mapu Slovenska na určovanie vonkajších vplyvov podľa STN 33 2000-5-51. Zameria polohu, prevedie vás jednotlivými vplyvmi, ukáže najkratšiu lehotu revízie a vytvorí protokol v PDF. Funguje v prehliadači na mobile aj počítači, bez inštalácie.

Ide o skúšobnú verziu, preto privítam pripomienky najmä k triedam a lehotám.

https://VASE_MENO.github.io/mapa-vplyvov-sk/
```

## Pred zverejnením

- Overte práva na prepočítané mapy SHMÚ a hranice okresov, pozri [ZDROJE.md](ZDROJE.md).
- Do repozitára nevkladajte vyplnené protokoly. Obsahujú mená a polohu a repozitár je verejný.
