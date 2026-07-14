# Custom Home Page (MkDocs)

This guide explains how to build a fully custom home page using MkDocs Material
for the Block Builder docs. It is written for developers who are new to MkDocs
and need a clear step-by-step process.

## 0) Files you will edit

- `mkdocs.yml`: theme config and `extra_css`.
- `docs/index.md`: enable the custom template.
- `docs/theme/overrides/home.html`: HTML structure of the custom homepage.
- `docs/assets/css/custom.css`: styling for the custom homepage.
- `docs/assets/`: images and static files used by the homepage.

## 1) Configure theme overrides and CSS

Make sure `mkdocs.yml` includes `custom_dir` and `extra_css`:

```yaml
theme:
  name: material
  custom_dir: docs/theme/overrides

extra_css:
  - assets/css/custom.css
```

Why:
- `custom_dir` tells MkDocs to use your HTML overrides.
- `extra_css` ensures your custom styling is loaded.

## 2) Activate the home template

Set the template in `docs/index.md`:

```md
---
template: home.html
title: Home
---
```

Without this front matter, MkDocs will render the default template instead.

## 3) Build the custom homepage layout

Create or update `docs/theme/overrides/home.html`:

```html
{% extends "main.html" %}

{% block tabs %}
  {{ super() }}

  <section class="bb-hero">
    <div class="md-grid md-typeset bb-hero__inner">
      <div class="bb-hero__content">
        <h1>Plan Every Step. Work Without Guesswork.</h1>
        <p>Everything you need to build, manage, and scale blocks.</p>
        <a class="bb-btn" href="{{ 'guides/authentication/login/' | url }}">
          Get Started
        </a>
      </div>
    </div>
  </section>
{% endblock %}

{% block content %}{% endblock %}
```

Key points:
- `{{ super() }}` preserves header and tabs.
- `md-grid md-typeset` matches Material spacing and typography.
- The empty `block content` prevents default page content from showing.

## 4) Add assets (images, icons, banners)

All assets must be inside `docs/assets/`.

Example file structure:

```
docs/assets/images/hero.png
docs/assets/images/banner.png
```

Use the `| url` filter:

```html
<img src="{{ 'assets/images/hero.png' | url }}" alt="Hero">
```

This works for both local preview and production build.

## 5) Style the homepage

Add CSS in `docs/assets/css/custom.css`:

```css
.bb-hero__content h1 {
  font-family: Helvetica, Arial, sans-serif;
  font-weight: 700;
  font-size: 31px;
  line-height: 1.2;
}
```

Use descriptive class names (e.g. `bb-hero`, `bb-plan`, `bb-footer`) so styles
are easy to find and maintain.

## 6) Preview locally

Run MkDocs from the project root:

```bash
mkdocs serve
```

Open `http://127.0.0.1:8000/`.

If CSS changes do not show:
- Hard refresh the browser.
- Confirm `extra_css` is present in `mkdocs.yml`.
- Check that the CSS file is under `docs/assets/css/`.

## 7) Troubleshooting checklist

- **Home page is default**: `index.md` missing `template: home.html`.
- **Assets missing**: file is outside `docs/assets/`.
- **Links broken**: use `{{ 'path' | url }}` in templates.
- **Layout weird on mobile**: add responsive CSS with media queries.

