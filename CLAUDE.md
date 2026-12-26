# CLAUDE.md

Static portfolio for Kieran Kelly on GitHub Pages at **chadnerd.lol**. Pushing `main` deploys it. No build step, no JavaScript, no framework.

- `index.html`: intro with contact links, Security, Experience, Projects, Education.
- `projects.html`: three featured projects (Nexus, notables, DuctTape, in that order), then a plain list. `index.html` links to `#nexus`, `#notables`, `#ducttape` and `#backquest`.
- Only link public repos. Kieran privated the rest on 2026-12-26; the list is in `~/.biz/profile.yaml`.
- `assets/site.css`: all styles. No inline styles.
- `assets/img/`: real screenshots from the project repos.

The header and footer are duplicated in both pages. Change both.

## Rules

- **Never put a phone number or email on the site.** Contact is GitHub, LinkedIn and Discord only. Don't link repos that expose either one.
- Facts come from `~/.biz/profile.yaml`. Project claims must match that repo's README, including its status (prototype means prototype).
- The clinic client stays unnamed: no organisation, domain or pricing. Don't tie it to Encogito.
- Copy is short and plain: what it is, what it does. No proficiency ratings, invented metrics, emoji or em dashes.
- Security claims need code or a role behind them. Bug bounty is "starting out" until there is a disclosed finding to link.
- Look: dark charcoal, off-white type, one amber accent, plain cards, real screenshots. No white theme, terminal styling, glows, gradients or scroll effects.
