# Contributing to Ponos

Thanks for considering a contribution!

## Setting up

Follow the "Getting started" section in the [README](./README.md) for
backend and frontend setup.

## Workflow

1. Fork the repo and create a branch off `main`: `git checkout -b feature/your-idea`.
2. Make your changes, following the existing code style (Django/DRF
   conventions on the backend, functional React components + Tailwind
   utility classes on the frontend).
3. Run the backend checks: `python manage.py check` and, if you've changed
   models, `python manage.py makemigrations --check`.
4. Run the frontend build: `npm run build` (this also type-checks).
5. Open a pull request describing what changed and why.

## Reporting bugs / requesting features

Please open a GitHub issue with steps to reproduce (for bugs) or a clear
description of the use case (for feature requests).

## Code of conduct

Be respectful and constructive. Harassment or discriminatory language of
any kind isn't tolerated.
