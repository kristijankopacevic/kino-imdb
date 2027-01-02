# kino-imdb

IMDb ratings for Kino, a personal TV app. GitHub Actions builds the index every day (`build.mjs`, the same code as Kino), **encrypts** it (`imdb-crypt.js`, secret `IMDB_KEY`) and puts it on the `data` branch. It cannot be read without the key. Source: IMDb datasets, personal non-commercial use. The code is maintained in the private Kino repository (`scripts/imdb-repo/`).
