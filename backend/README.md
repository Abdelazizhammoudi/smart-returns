# Smart Returns Backend

## Overview

This Django backend provides the catalog and fit-recommendation API used by the
Smart Returns application. Fit recommendations are estimates based on garment
ease rules in `fitting/engine.py`; they are not clinically or commercially
validated sizing standards.

## Local setup

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo
python manage.py runserver
```

The API is mounted below `/api/`:

- `GET /api/products/` - published products and available sizes
- `POST /api/recommend/` - fit recommendation for a body and product
- `POST /api/feedback/` - anonymous fit-feedback submission
