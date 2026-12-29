# Demo page

This page answers questions with the FAQ search from `../search`, inside the visitor's browser. There is no backend and no language model: the replies are the answers in `../data/faq.csv`.

## Run

```bash
npm install
npm run dev
```

## Notes

- The first question downloads about 30 MB for the search. The browser keeps the model after that.
- `npm run build` writes the site to `dist/`. It needs `../search` and `../data`.
- Tailwind does not run here. The utility classes are written by hand in `src/index.css`.
