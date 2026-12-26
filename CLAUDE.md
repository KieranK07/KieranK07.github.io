# CLAUDE.md

Static portfolio for Kieran Kelly on GitHub Pages at **chadnerd.lol**. Pushing `main` deploys it. No build step, no JavaScript, no framework.

- `index.html`: intro, Experience, Encogito, Education, short project list, Contact.
- `projects.html`: three featured projects (backquest, Nexus, notables, in that order), then the rest. `#backquest`, `#nexus`, `#notables` and `#swarf` are linked from `index.html`.
- `assets/site.css`: all styles. No inline styles.
- `assets/img/`: real screenshots from the project repos. `pour.webp` loops 3 times, then stops; reduced-motion visitors get `pour-still.webp`.

The header, contact section and footer are duplicated in both pages. Change both.

## Rules

- **Never put a phone number or email on the site.** Contact is LinkedIn and GitHub only. Don't link repos that expose either one.
- Facts come from `~/.biz/profile.yaml`. Project claims must match that repo's README, including its status (prototype means prototype).
- The clinic client stays unnamed: no organisation, domain or pricing. Don't tie it to Encogito.
- loupe is unfinished. Don't list it.
- Copy is short and plain: what it is, what it does. No proficiency ratings, invented metrics, emoji or em dashes.
- Look: white page, black type, one blue for links, real screenshots. No terminal styling, glows, gradients, decorative icons or scroll effects.
